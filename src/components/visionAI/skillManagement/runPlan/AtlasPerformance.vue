<template>
  <el-dialog title="视频分析链路" :visible.sync="visible" append-to-body width="92%" custom-class="atlas-perf" @close="stop">
    <div class="tools">
      <div><b>{{ rows.length }} 个任务</b>　目标 ≥ 10 FPS　<span>{{ updated || '等待首批统计' }}</span></div>
      <div>
        <el-switch v-model="auto" active-text="每 5 秒刷新" @change="schedule" />
        <el-button size="mini" icon="el-icon-refresh" :loading="busy" @click="load">刷新</el-button>
        <el-button type="primary" size="mini" @click="download">导出诊断</el-button>
      </div>
    </div>
    <div class="tiles">
      <div v-for="s in cards" :key="s.name"><span>{{ s.name }}</span><strong>{{ s.value }}</strong></div>
    </div>
    <section class="resource">
      <b>视频资源 · {{ resources.version || '等待服务' }}</b>
      <span v-if="resources.version">　结果录像策略 {{ policy }}　告警视频 {{ resources.alert_video ? '开' : '关' }}　{{ resources.bounded ? '队列上限 '+resources.queue : '原编码参数' }}</span>
      <small v-else>　资源接口暂不可用，任务统计仍可查看</small>
      <div class="resgrid">
        <div v-for="item in metrics" :key="item[0]"><small>{{item[0]}}</small><b>{{fmt(item[1])}}</b></div>
      </div>
      <small>{{ host.age_s==null ? '主机数据未采集或已过期' : '主机采样距请求 '+host.age_s+' 秒' }} · — 表示未获取。进程 PSS 与容器内存不相加。HLS-fMP4 与录像单独统计。</small>
    </section>
    <el-table :data="rows" max-height="490" stripe @row-click="inspect" style="width:100%">
      <el-table-column label="任务 / 摄像机" min-width="185" fixed>
        <template slot-scope="{row}"><b>#{{ row.id }} · {{ row.camera }}</b><br><small>{{ row.model }} · {{ routeLabel(row) }}</small></template>
      </el-table-column>
      <el-table-column label="运行状态" width="124">
        <template slot-scope="{row}"><el-tag size="mini" :type="row.type">{{ row.label }}</el-tag></template>
      </el-table-column>
      <el-table-column label="接收包/秒" width="106" align="right">
        <template slot-scope="{row}">{{ fmt((resources.rx||{})[row.id]) }}</template>
      </el-table-column>
      <el-table-column v-for="c in columns" :key="c.key" :label="c.title" :min-width="c.width || 92" align="right">
        <template slot-scope="{row}"><span :class="{low: c.rate && row[c.key]!=null && row[c.key]<10}">{{ fmt(row[c.key]) }}</span></template>
      </el-table-column>
      <el-table-column width="80" fixed="right"><template slot-scope="{row}"><el-button type="text" @click.stop="inspect(row)">详情</el-button></template></el-table-column>
    </el-table>
    <p>近 5 秒统计。新帧仅统计带本次分析结果的推流写入，重复画面不计入。接收包/秒由现场验收工具测量，45 秒后过期，可能包含重复画面。P95 单位为毫秒，丢帧为任务启动后累计。</p>
    <div v-if="detail">
      <h4>#{{detail.id}}　{{detail.camera}}　{{detail.label}}</h4>
      <template v-if="detail.report">
        <p>{{detail.report.backend}}　{{detail.report.skill}}　预取深度 {{detail.report.forward_depth}}　推流编码 {{detail.report.encoder || '未知'}}　{{detail.report.pipeline_version}}</p>
        <p v-if="detail.report.resource">任务 RSS {{fmt(detail.report.resource.task_rss_mib)}} MiB　FFmpeg RSS {{fmt(detail.report.resource.ffmpeg_rss_mib)}} MiB　FFmpeg 实际线程 {{fmt(detail.report.resource.ffmpeg_threads)}}　编码线程设定 {{fmt(detail.report.resource.encoder_threads)}}　输入队列上限 {{fmt(detail.report.resource.queue)}}</p>
        <p>调度策略　{{routeLabel(detail)}}　目标 {{fmt(detail.target)}} FPS　累计检测失败 {{detail.report.performance.detect_errors || 0}} 次　渲染覆盖 {{detail.report.performance.render_evicted || 0}} 次　推流过期 {{detail.report.performance.stream_expired || 0}} 帧　超预算替换 {{detail.report.performance.stream_superseded || 0}} 帧</p>
        <p v-if="detail.report.quality && Object.keys(detail.report.quality).length">画质按原频率轮询，检测 FPS 统计套件处理次数。<span v-for="(q,key) in detail.report.quality" :key="key">{{key}} · {{q.n}} 次 · 失败 {{q.errors || 0}} · P95 {{fmt(q.p95)}} ms　</span></p>
        <p v-if="detail.report.failure_hint" role="alert" style="color:#a32722">检测失败 · {{detail.report.failure_hint}}　累计 {{detail.report.performance.detect_errors}} 次</p>
        <div v-if="detail.report.crowd" class="resource">
          <b>罐笼跟踪前目标 {{detail.report.crowd.last}} 个 · 最近 128 帧按目标数分组</b>
          <p v-for="(band,k) in detail.report.crowd.bands" :key="k">
            {{k}} 个 · {{band.n}} 帧　P95（毫秒）　后处理 {{fmt((band.postprocess_ms||{}).p95)}}　跟踪含轨迹 {{fmt((band.track_history_ms||{}).p95)}}　过线与围栏 {{fmt((band.line_state_ms||{}).p95)}}
          </p>
        </div>
        <div class="stages">
          <div v-for="s in stages" :key="s.key"><span>{{s.title}}</span><b>{{fmt(s.p95)}}</b><small>P50 {{fmt(s.p50)}} · 峰值 {{fmt(s.max)}}</small></div>
        </div>
        <details><summary>全部计数与阶段耗时</summary><pre>{{ JSON.stringify(detail.report,null,2) }}</pre></details>
      </template>
    </div>
  </el-dialog>
</template>
<script>
import { systemMonitorAPI } from '@/components/service/VisionAIService.js'
const labels={graph_commit:"尾随跟踪与规则",quality_child:"画质子项",track_history:"跟踪含轨迹",line_state:"过线与围栏",read:'共享帧读取', input_age:'送检时帧龄',queue:'进入计算前等待',dispatch:'调度等待',preprocess:'预处理',infer_rtt:'推理往返',postprocess:'后处理',track:'跟踪',event:'业务事件',event_image:'事件截图',db_commit:'数据库提交',redis_count:'人数缓存',render_wait:'等待绘制',draw:'画框',osd:'OSD 发布',ffmpeg_stdin:'FFmpeg 写入',venc_submit:'硬编提交',push:'推流调用',capture_to_push:'采集到推流写入'}
export default {
  data:()=>({visible:false,auto:true,busy:false,timer:null,run:0,ids:[],rows:[],selected:null,updated:'',
    resources:{},columns:[{key:'target',title:'目标 FPS'},{key:'input',title:'送检 FPS',rate:true},{key:'done',title:'检测 FPS',rate:true},{key:'fresh',title:'新帧 FPS',rate:true},{key:'queue',title:'队列深度'},{key:'dispatch',title:'调度 P95'},{key:'infer',title:'往返 P95'},{key:'track',title:'跟踪 P95'},{key:'post',title:'后处理 P95',width:104},{key:'age',title:'推流 P95'},{key:'drops',title:'丢帧'}]}),
  computed:{
    host(){return this.resources.host||{}},
    policy(){return ({always:'持续',plan:'跟随计划',off:'关闭'})[this.resources.record_mode]||'未知'},
    metrics(){
      const r=this.resources,h=this.host,ob=r.objects||{}
      return [['媒体容器 MiB',h.gowvp_mib],['API MiB',h.api_mib],['媒体套接字',h.media_sockets],['fMP4 开关',r.enable_hls_fmp4],['媒体源',r.sources],['结果流',r.detection],['识别流 MP4',r.mp4_detection],['其他流 MP4',r.mp4_other],['HLS-fMP4 流',r.hls],['HLS 读者',r.readers],['按需生成 1=开',r.hls_demand],
        ['主机可用 GiB',h.available_gib],['媒体 PSS MiB',h.media_pss_mib],['媒体增量 MiB',h.media_growth_mib],['写入 MiB/s',h.media_write_mib_s],
        ['Worker MiB',h.worker_mib],['推理服务 MiB',h.infer_mib],['Worker CPU %',h.worker_cpu],['TCP 会话',ob.TcpSession],['帧对象',ob.Frame],['缓冲对象',ob.Buffer]]
    },
    cards(){
      const live=this.rows.filter(r=>r.report&&!r.stale)
      const rates=live.filter(r=>r.fresh!=null).map(r=>r.fresh)
      return [{name:'有统计的相机',value:new Set(live.map(r=>r.report.camera_id).filter(Boolean)).size},
        {name:'检测达标任务',value:live.filter(r=>r.done>=10).length},
        {name:'检测与新帧速度达标',value:live.filter(r=>r.done>=10&&r.fresh>=10).length},
        {name:'最慢新帧 FPS',value:rates.length?this.fmt(Math.min(...rates)):'—'}]
    },
    detail(){return this.rows.find(r=>r.id===this.selected)},
    stages(){const ms=this.detail.report.stage_ms||{};return Object.keys(labels).filter(k=>ms[k]).map(key=>({key,title:labels[key],...ms[key]}))}
  },
  beforeDestroy(){this.stop()},
  methods:{
    routeLabel(row) {
      const p=row.report||{}, key=p.selection||''
      const map={'auto-tail':'尾随预取','auto-counts':'人数自动','auto-gate':'闸机自动','auto-cage':'罐笼自动','auto-quality':'画质轮询',selected:'指定任务',excluded:'手动排除','invalid-config':'配置异常',original:'原流程'}
      return map[key] || p.pipeline_version || '待采样'
    },
    fmt(v){return typeof v==='number'?Number(v.toFixed(2)):'—'},
    open(tasks){
      this.stop()
      this.rows=[];this.resources={};this.updated='';this.ids=tasks.filter(t=>t.task_id);this.visible=true
      this.selected=this.ids.length===1?this.ids[0].task_id:null
      this.load()
    },
    stop(){this.run++;clearTimeout(this.timer);this.busy=false},
    schedule(){clearTimeout(this.timer);if(this.visible&&this.auto&&!this.busy)this.timer=setTimeout(()=>this.load(),5000)},
    inspect(row){this.selected=row.id},
    async row(t){
      const id=t.task_id,camera=t.camera_name||String(t.camera_id||'')
      try{
        const res=await systemMonitorAPI.getTaskPerformance(id)
        const d=res.data||{},p=d.performance
        if(!p||!p.performance)return {id,camera,type:'info',label:d.error?'未运行':'等待心跳'}
        const s=p.performance,ms=p.stage_ms||{}
        const stale=!!(d.heartbeat&&Date.now()/1000-d.heartbeat>15)||p.last_result_age_s>5
        const fresh=d.streaming&&(p.fresh_enabled||p.atlas_10fps)?s.fresh_push_fps:null
        const highAge=(ms.capture_to_push||{}).p95>500
        const pass=s.detection_fps>=10&&fresh>=10
        const failed=p.failure_hint||Object.keys(p.quality||{}).some(k=>p.quality[k].errors>0)||(!s.frames_detected && s.detect_errors>0)
        return {id,camera:camera||p.camera_id,model:p.model||p.skill,report:p,stale,heartbeat:d.heartbeat,
          type:failed||stale?'danger':pass&&!highAge?'success':'warning',label:failed?'检测失败':stale?'统计过期':!d.streaming?'未推流':highAge?'延迟偏高':!p.atlas_10fps?'原模式':pass?'写入达标':'待排查',
          target:p.target_fps,input:s.input_fps,done:s.detection_fps,fresh,queue:(p.queue_status||{}).frame_buffer_size,
          dispatch:(ms.dispatch||{}).p95,track:(ms.track||{}).p95,infer:(ms.infer_rtt||{}).p95,post:(ms.postprocess||{}).p95,age:(ms.capture_to_push||{}).p95,drops:s.frames_dropped}
      }catch(e){return {id,camera,type:'danger',label:'读取失败'}}
    },
    async load(){
      if(this.busy)return
      const seq=++this.run,rows=[]
      this.busy=true
      try{
        systemMonitorAPI.getVideoResources().then(res=>{
          if(seq===this.run)this.resources=res.data||{}
        }).catch(()=>{if(seq===this.run)this.resources={}})
        for(let i=0;i<this.ids.length;i+=4){
          const group=await Promise.all(this.ids.slice(i,i+4).map(t=>this.row(t)))
          if(seq!==this.run)return
          rows.push(...group)
        }
        this.rows=rows;this.updated=new Date().toLocaleTimeString()
      }finally{if(seq===this.run){this.busy=false;this.schedule()}}
    },
    download(){
      const url=URL.createObjectURL(new Blob([JSON.stringify({time:new Date().toISOString(),resources:this.resources,rows:this.rows},null,2)],{type:'application/json'}))
      const a=document.createElement('a');a.href=url;a.download='atlas-v430-'+Date.now()+'.json';a.click()
      setTimeout(()=>URL.revokeObjectURL(url),1000)
    }
  }
}
</script>
<style scoped>
.resource{padding:14px 18px;margin:12px 0;background:#f0f8f6;color:#18554f;border-left:3px solid #20988b}
.resgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(116px,1fr));gap:12px;margin:12px 0}
.resgrid b{display:block;font-size:18px;font-variant-numeric:tabular-nums}
.tools,.tiles,.stages{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.tools{justify-content:space-between}.tools .el-switch{margin-right:16px}
.tiles,.stages{margin:16px 0}.tiles>div,.stages>div{flex:1;min-width:145px;background:#f2f6fc;border-radius:7px;padding:14px}
strong,.stages b{display:block;font-size:23px;margin-top:6px;color:#155a94}
.low{color:#c05614;font-weight:bold}small,p{color:#687789}pre{max-height:260px;overflow:auto}
</style>
