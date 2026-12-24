<template>
  <el-drawer
    :visible.sync="innerVisible"
    size="880px"
    :wrapper-closable="false"
    :show-close="true"
    custom-class="run-plan-drawer"
    @closed="onClosed">
    <div slot="title" class="drawer-title">
      <span class="drawer-title__text">{{ drawerTitle }}</span>
      <el-tag v-if="isView" size="mini" type="info" effect="plain">只读</el-tag>
    </div>

    <div class="drawer-body">
      <!-- 步骤条 -->
      <div class="step-bar">
        <div
          v-for="(s, i) in stepLabels"
          :key="i"
          class="step-item"
          :class="{ active: step === i, done: step > i }"
          @click="!isView && goStep(i)">
          <span class="step-num">{{ step > i ? '✓' : i + 1 }}</span>
          <span class="step-label">{{ s }}</span>
        </div>
      </div>

      <!-- 步骤1：基本信息 -->
      <div v-show="step === 0" class="step-pane">
        <div class="form-section">
          <div class="section-head"><i class="el-icon-info"></i> 基本信息</div>
          <el-form label-width="100px" size="small" :disabled="isView">
            <el-form-item label="AI技能" required>
              <el-select
                v-model="form.skill_ref"
                filterable
                placeholder="请选择 AI 技能"
                :disabled="isView"
                style="width: 100%; max-width: 480px;"
                @change="onSkillChange">
                <el-option
                  v-for="s in skillOptions"
                  :key="s.ref"
                  :label="s.label"
                  :value="s.ref">
                  <div class="skill-option">
                    <span class="skill-option__name">{{ s.label }}</span>
                    <el-tag :type="kindTagType(s.kind)" size="mini" effect="plain">{{ s.kindLabel }}</el-tag>
                  </div>
                </el-option>
              </el-select>
            </el-form-item>

            <el-form-item v-if="showModelSelect" label="推理模型" class="model-select-item">
              <div class="model-tip">
                <i class="el-icon-info"></i>
                按添加顺序生效（第 1 个、第 2 个…），须与技能约定一致；例如车牌识别先检测后识别。清空则沿用技能默认模型。
              </div>
              <div v-if="skillDefaultModels.length" class="hint model-default-hint">
                技能默认（按顺序）：{{ skillDefaultModels.join(' → ') }}
                <span v-if="modelCountHint" class="model-count-hint">{{ modelCountHint }}</span>
              </div>
              <div class="model-selector">
                <div class="ms-available">
                  <div class="ps-head">可选模型</div>
                  <el-input
                    v-model="modelFilterQuery"
                    size="mini"
                    clearable
                    prefix-icon="el-icon-search"
                    placeholder="搜索模型名称"
                    :disabled="isView"
                    @focus="ensureModelOptions"
                    @clear="loadModelOptions('')"
                    @input="onModelFilterInput">
                  </el-input>
                  <div class="ps-list" v-loading="modelOptionsLoading">
                    <div
                      v-for="m in availableModelOptions"
                      :key="m.name + '-' + (m.version || '')"
                      class="ps-item org-item"
                      :class="{ disabled: isView || isModelSelected(m) }"
                      @click="!isView && !isModelSelected(m) && addRequiredModel(m)">
                      <i class="el-icon-cpu"></i>
                      <span class="org-name" :title="modelOptionLabel(m)">{{ modelOptionLabel(m) }}</span>
                      <span v-if="isModelSelected(m)" class="org-count">已选</span>
                    </div>
                    <div v-if="!modelOptionsLoading && !availableModelOptions.length" class="empty-tip-sm">
                      {{ modelFilterQuery ? '无匹配模型' : '暂无可用模型' }}
                    </div>
                  </div>
                  <div v-if="!isView" class="ps-tree-tip">点击左侧模型按顺序加入右侧</div>
                </div>
                <div class="ms-selected">
                  <div class="ps-head">
                    已选模型 ({{ form.required_models.length }})
                    <a v-if="!isView && form.required_models.length" class="clear-link" @click="clearRequiredModels">清空</a>
                  </div>
                  <div class="ps-list">
                    <div
                      v-for="(name, idx) in form.required_models"
                      :key="name + '-' + idx"
                      class="ps-item selected-item model-selected-item">
                      <div class="selected-item__main">
                        <span class="selected-item__name">
                          <span class="model-order-badge">{{ idx + 1 }}</span>
                          {{ selectedModelLabel(name, idx) }}
                        </span>
                        <span v-if="skillDefaultModels[idx]" class="selected-item__status">
                          对应默认：{{ skillDefaultModels[idx] }}
                        </span>
                      </div>
                      <div v-if="!isView" class="model-item-actions">
                        <i
                          class="el-icon-top"
                          :class="{ disabled: idx === 0 }"
                          title="上移"
                          @click="moveRequiredModel(idx, -1)"></i>
                        <i
                          class="el-icon-bottom"
                          :class="{ disabled: idx >= form.required_models.length - 1 }"
                          title="下移"
                          @click="moveRequiredModel(idx, 1)"></i>
                        <i class="el-icon-close" title="移除" @click="removeRequiredModel(idx)"></i>
                      </div>
                    </div>
                    <div v-if="!form.required_models.length" class="empty-tip-sm">
                      请从左侧选择模型；不选则使用技能默认
                    </div>
                  </div>
                </div>
              </div>
            </el-form-item>

            <el-form-item v-if="showTrackingSelect" label="跟踪算法">
              <el-select
                v-model="form.tracking_algorithm"
                clearable
                filterable
                placeholder="默认使用技能配置的跟踪算法"
                :disabled="isView"
                style="width: 100%; max-width: 480px;"
                @clear="onTrackingAlgorithmClear">
                <el-option
                  v-for="opt in trackingAlgorithmOptions"
                  :key="opt.value"
                  :label="opt.label"
                  :value="opt.value">
                </el-option>
              </el-select>
              <div class="hint">
                技能默认：{{ trackingAlgorithmLabel(skillDefaultTrackingAlgorithm) }}；不选或清空则沿用默认算法
              </div>
            </el-form-item>

            <el-form-item label="计划启停" required>
              <el-switch v-model="form.enabled" active-text="开启" inactive-text="关闭"></el-switch>
            </el-form-item>

            <el-form-item label="运行周期" required>
              <div class="hint">按所选星期执行。运行时段不填则全天运行；填写后按该时段启停</div>
              <div class="cycle-box">
                <div class="cycle-row">
                  <span class="cycle-label">运行频率<span class="req">*</span></span>
                  <div class="weekday-group">
                    <span
                      v-for="d in weekDays"
                      :key="d.value"
                      class="weekday"
                      :class="{ active: form.run_cycle.weekdays.includes(d.value), disabled: isView }"
                      @click="!isView && toggleWeekday(d.value)">{{ d.label }}</span>
                  </div>
                </div>
                <div class="cycle-row" v-for="(p, i) in form.run_cycle.periods" :key="i">
                  <span class="cycle-label">{{ i === 0 ? '运行时段' : '' }}</span>
                  <el-time-picker v-model="p.start" value-format="HH:mm" format="HH:mm" placeholder="开始，可空" clearable size="small" style="width: 130px;"></el-time-picker>
                  <span class="dash">至</span>
                  <el-time-picker v-model="p.end" value-format="HH:mm" format="HH:mm" placeholder="结束，可空" clearable size="small" style="width: 130px;"></el-time-picker>
                  <i v-if="i > 0 && !isView" class="el-icon-delete del-period" @click="removePeriod(i)"></i>
                </div>
                <a class="add-period" v-if="form.run_cycle.periods.length < 5 && !isView" @click="addPeriod">
                  <i class="el-icon-plus"></i> 添加时段 ({{ form.run_cycle.periods.length }}/5)
                </a>
              </div>
            </el-form-item>
          </el-form>
        </div>

        <div class="form-section">
          <div class="section-head"><i class="el-icon-location-outline"></i> 点位选择</div>
          <div class="point-tip">
            <i class="el-icon-info"></i>
            每个点位与技能组合将生成一条独立的运行计划
          </div>
          <div class="point-selector">
            <div class="ps-tree">
              <channel-tree-panel @channel-click="onChannelTreeClick"></channel-tree-panel>
              <div v-if="!isView" class="ps-tree-tip">点击通道节点即可加入已选列表</div>
            </div>
            <div class="ps-selected">
              <div class="ps-head">
                已选点位 ({{ form.cameras.length }})
                <a v-if="!isView && form.cameras.length" class="clear-link" @click="clearSelected">清空</a>
              </div>
              <div class="ps-list">
                <div v-for="c in form.cameras" :key="c.camera_id" class="ps-item selected-item">
                  <div class="selected-item__main">
                    <span class="selected-item__name">
                      <i class="el-icon-video-camera"></i> {{ c.camera_name }}
                    </span>
                    <span class="selected-item__status">
                      <span class="status-dot" :class="'is-' + cameraStatusInfo(c).cat"></span>
                      {{ cameraStatusInfo(c).text }}
                    </span>
                  </div>
                  <i v-if="!isView" class="el-icon-close" @click="removeSelected(c)"></i>
                </div>
                <div v-if="!form.cameras.length" class="empty-tip-sm">请从左侧组织树选择点位</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 步骤2：运行参数 -->
      <div v-show="step === 1" class="step-pane">
        <div class="form-section">
          <div class="section-head"><i class="el-icon-video-camera"></i> 视频抽帧配置</div>
          <el-form label-width="100px" size="small" :disabled="isView">
            <el-form-item label="抽取规则">
              <div class="frame-box">
                <span class="frame-text">每</span>
                <el-input-number v-model="form.frame_extraction.interval_seconds" :min="1" :max="60" size="small" controls-position="right" style="width:100px;"></el-input-number>
                <span class="frame-text">秒，抽取</span>
                <el-input-number v-model="form.frame_extraction.frames" :min="1" :max="30" size="small" controls-position="right" style="width:100px;"></el-input-number>
                <span class="frame-text">帧</span>
              </div>
              <div class="hint">固定频率抽帧，支持 1 秒多帧或多秒 1 帧</div>
            </el-form-item>
            <el-form-item v-if="isPersonCountSkill" label="显示检测框">
              <div class="rtsp-streaming-row">
                <span class="rtsp-streaming-row__label">后端绘制检测框：</span>
                <el-switch
                  v-model="showDetectionBoxes"
                  active-color="#67C23A"
                  inactive-color="#909399">
                </el-switch>
                <span class="rtsp-streaming-row__status" :class="{ 'is-on': showDetectionBoxes }">
                  {{ showDetectionBoxes ? '已开启' : '已关闭' }}
                </span>
              </div>
              <div class="hint">开启后检测框由后端画在同一帧上，实时监控改为播放这路画面。关闭后只显示人数。保存计划后生效。</div>
              <div v-if="showDetectionBoxes" class="rtsp-stream-urls">
                <div v-if="!resultStreams.length" class="hint">保存计划并生成子任务后，这里显示每个点位的画面地址</div>
                <div v-for="item in resultStreams" :key="'box-' + item.task_id" class="rtsp-stream-url">
                  <div v-if="item.camera_name || item.camera_id" class="rtsp-stream-url__name">
                    {{ item.camera_name || item.camera_id }}
                  </div>
                  <div class="rtsp-stream-url__line">
                    <span class="rtsp-stream-url__proto">RTSP</span>
                    <span class="rtsp-stream-url__value" :title="item.rtsp">{{ item.rtsp }}</span>
                    <span class="rtsp-stream-url__copy" @click.stop="copyStreamUrl(item.rtsp)">复制</span>
                  </div>
                </div>
              </div>
            </el-form-item>
            <el-form-item v-if="form.skill_kind !== 'llm' && !isPersonCountSkill" label="实时推流">
              <div class="rtsp-streaming-row">
                <span class="rtsp-streaming-row__label">检测结果实时推流：</span>
                <el-switch
                  v-model="rtspStreamingEnabled"
                  active-color="#67C23A"
                  inactive-color="#909399">
                </el-switch>
                <span class="rtsp-streaming-row__status" :class="{ 'is-on': rtspStreamingEnabled }">
                  {{ rtspStreamingEnabled ? '已启用' : '已禁用' }}
                </span>
                <el-tooltip content="开启后将实时推流检测结果画面，会消耗较多系统资源，不推荐使用" placement="top">
                  <i class="el-icon-question rtsp-streaming-row__help"></i>
                </el-tooltip>
              </div>
              <el-alert
                v-if="rtspStreamingEnabled"
                class="rtsp-streaming-alert"
                title="注意：开启实时推流会显著增加系统资源消耗，建议仅在必要时使用"
                type="warning"
                :closable="false"
                show-icon>
              </el-alert>
              <div v-if="rtspStreamingEnabled" class="rtsp-stream-urls">
                <div v-if="!resultStreams.length" class="hint">保存计划并生成子任务后，这里显示每个点位的 OSD 视频流地址</div>
                <div v-for="item in resultStreams" :key="item.task_id" class="rtsp-stream-url">
                  <div v-if="item.camera_name || item.camera_id" class="rtsp-stream-url__name">
                    {{ item.camera_name || item.camera_id }}
                  </div>
                  <div class="rtsp-stream-url__line">
                    <span class="rtsp-stream-url__proto">RTSP</span>
                    <span class="rtsp-stream-url__value" :title="item.rtsp">{{ item.rtsp }}</span>
                    <span class="rtsp-stream-url__copy" @click.stop="copyStreamUrl(item.rtsp)">复制</span>
                  </div>
                  <div class="rtsp-stream-url__line">
                    <span class="rtsp-stream-url__proto">RTMP</span>
                    <span class="rtsp-stream-url__value" :title="item.rtmp">{{ item.rtmp }}</span>
                    <span class="rtsp-stream-url__copy" @click.stop="copyStreamUrl(item.rtmp)">复制</span>
                  </div>
                </div>
              </div>
            </el-form-item>
          </el-form>
        </div>

        <div class="form-section" v-if="form.skill_kind !== 'llm'">
          <div class="section-head"><i class="el-icon-setting"></i> 技能参数</div>
          <div v-if="skillParamsLoading" class="skill-params-hint">
            <i class="el-icon-loading"></i> 正在加载技能参数…
          </div>
          <div v-else-if="!skillParamFields.length" class="skill-params-hint">该技能暂无可配置参数</div>
          <el-form v-else label-width="240px" size="small" :disabled="isView" class="skill-params-form">
            <el-form-item v-for="p in skillParamFields" :key="p.key" :label="p.label || p.key" class="skill-param-row">
              <template v-if="p.type === 'number'">
                <el-input-number
                  v-model="form.skill_params[p.key]"
                  :step="getNumberStep(p.default)"
                  :precision="getNumberPrecision(p.default)"
                  controls-position="right"
                  class="skill-param-number">
                </el-input-number>
              </template>
              <template v-else-if="p.type === 'boolean'">
                <el-switch v-model="form.skill_params[p.key]"></el-switch>
              </template>
              <template v-else-if="p.type === 'select'">
                <el-select v-model="form.skill_params[p.key]" style="width: 220px;">
                  <el-option
                    v-for="opt in p.options"
                    :key="opt.value"
                    :label="opt.label"
                    :value="opt.value">
                  </el-option>
                </el-select>
              </template>
              <template v-else-if="p.type === 'array'">
                <div class="param-readonly-tags">
                  <el-tag v-for="(item, idx) in form.skill_params[p.key]" :key="idx" size="mini" type="info">{{ item }}</el-tag>
                </div>
              </template>
              <template v-else-if="p.type === 'object'">
                <pre class="param-readonly-json">{{ formatParamValue(form.skill_params[p.key]) }}</pre>
              </template>
              <template v-else-if="p.type === 'image'">
                <div class="ref-image-panel">
                  <div v-if="p.hint" class="ref-image-hint">{{ p.hint }}</div>
                  <div v-if="!form.cameras.length" class="ref-image-empty">请先在上一步选择点位</div>
                  <div v-for="c in form.cameras" :key="c.camera_id" class="ref-image-row">
                    <div class="ref-image-meta">
                      <span class="ref-image-cam">{{ c.camera_name }}</span>
                      <span class="ref-image-state" :class="cameraRefObject(c.camera_id) ? 'is-ok' : 'is-miss'">
                        {{ cameraRefObject(c.camera_id) ? '已设置' : '未设置' }}
                      </span>
                    </div>
                    <div class="ref-image-preview">
                      <img v-if="refPreviewBlobs[c.camera_id]" :src="refPreviewBlobs[c.camera_id]" alt="校准模板">
                      <span v-else class="ref-image-ph"><i class="el-icon-picture-outline"></i></span>
                    </div>
                    <div class="ref-image-actions" v-if="!isView">
                      <el-button
                        type="primary"
                        size="mini"
                        plain
                        icon="el-icon-camera"
                        :loading="!!capturingRef[c.camera_id]"
                        @click="captureRefFromCamera(c)">
                        从点位截图
                      </el-button>
                      <el-upload
                        action="#"
                        :show-file-list="false"
                        :disabled="!!uploadingRef[c.camera_id]"
                        accept="image/jpeg,image/png,image/bmp,image/webp,.jpg,.jpeg,.png,.bmp,.webp"
                        :http-request="opt => uploadRefForCamera(c, opt)">
                        <el-button size="mini" icon="el-icon-upload2" :loading="!!uploadingRef[c.camera_id]">上传图片</el-button>
                      </el-upload>
                    </div>
                  </div>
                </div>
              </template>
              <template v-else>
                <el-input v-model="form.skill_params[p.key]" class="skill-param-input"></el-input>
              </template>
            </el-form-item>
          </el-form>
        </div>

        <div class="form-section" v-if="showDrawSection">
          <div class="section-head section-head--with-action">
            <span><i class="el-icon-crop"></i> 区域绘制</span>
            <span class="section-osd">
              <span class="section-osd__label">
                围栏外也画框
                <el-tooltip placement="top" content="默认打开：画面上围栏外的目标也会画虚线框，方便核对。关掉后前端只能看到围栏内的检测框。无论开还是关，告警都只数围栏里的。">
                  <i class="el-icon-question section-osd__help"></i>
                </el-tooltip>
              </span>
              <el-switch v-model="form.show_outside_fence" :disabled="isView"></el-switch>
            </span>
          </div>
          <div v-if="fenceRequired" class="region-required-hint">该技能把电子围栏设为必填：未绘制框的点位不会启动任务。</div>
          <div v-if="requiredLineFields.length" class="region-required-hint">该技能要求绘制点线（{{ requiredLineFields.map(f => f.label).join('、') }}）：未绘制的点位无法完成配置。</div>
          <div class="region-draw">
            <div class="region-list">
              <div
                v-for="c in form.cameras"
                :key="c.camera_id"
                class="region-cam"
                :class="{ active: currentFenceCam && currentFenceCam.camera_id === c.camera_id }"
                @click="currentFenceCam = c">
                <i class="el-icon-video-camera"></i>
                <span class="region-cam__name">{{ c.camera_name }}</span>
                <span class="region-cam__badge" :class="drawBadgeClass(c)">
                  {{ drawBadgeText(c) }}
                </span>
              </div>
              <div v-if="!form.cameras.length" class="empty-tip-sm">请先选择点位</div>
            </div>
            <div class="region-canvas" v-if="currentFenceCam">
              <div class="region-toolbar">
                <span class="region-status__label">检测区域 / 点线</span>
                <el-button v-if="!isView" type="primary" size="mini" plain icon="el-icon-edit-outline" @click="openFence(currentFenceCam)">
                  {{ anyDrawn(currentFenceCam) ? '重新绘制' : '开始绘制' }}
                </el-button>
              </div>
              <div class="region-preview">
                <fence-preview
                  :key="currentFenceCam.camera_id"
                  :src="snapshotUrl(currentFenceCam.camera_id)"
                  :fence="currentFenceCam.fence">
                </fence-preview>
                <div class="region-preview__ph">
                  <i class="el-icon-picture-outline"></i>
                  <span>点位画面预览</span>
                </div>
              </div>
            </div>
            <div class="region-canvas region-canvas--empty" v-else>
              <div class="empty-tip-sm"><i class="el-icon-video-camera"></i><br>请选择左侧点位</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 步骤3：预警规则 -->
      <div v-show="step === 2" class="step-pane">
        <div class="form-section">
          <div class="section-head"><i class="el-icon-bell"></i> 预警信息</div>
          <el-form label-width="100px" size="small" :disabled="isView">
            <el-form-item label="预警名称" required>
              <el-input
                v-model="form.alert_name"
                maxlength="30"
                show-word-limit
                placeholder="默认使用技能名称"
                style="width: 100%; max-width: 420px;"
                @input="onAlertNameInput">
              </el-input>
              <div class="hint">默认使用技能名称，可自定义修改</div>
            </el-form-item>
            <el-form-item label="预警等级" required>
              <el-select
                v-model="form.alert_level"
                placeholder="请选择预警等级"
                class="alert-level-select"
                popper-class="alert-level-select-dropdown">
                <el-option
                  v-for="lv in alertLevels"
                  :key="lv.value"
                  :label="lv.label"
                  :value="lv.value">
                  <span class="alert-level-option">
                    <span class="alert-level-option__left">
                      <i class="level-dot" :class="'level-dot--' + lv.value"></i>
                      {{ lv.label }}
                    </span>
                    <el-tag :type="lv.tagType" size="mini" effect="plain">{{ lv.short }}</el-tag>
                  </span>
                </el-option>
              </el-select>
            </el-form-item>
            <el-form-item label="是否预警合并">
              <div class="merge-switch-row">
                <el-switch
                  v-model="form.alert_config.merge_enabled"
                  active-text="开启"
                  inactive-text="关闭">
                </el-switch>
                <el-popover
                  placement="bottom-start"
                  width="440"
                  trigger="click"
                  popper-class="merge-effect-popover">
                  <div class="merge-effect-popover__body">
                    <div class="merge-effect-popover__title">合并效果说明</div>
                    <img
                      src="/static/img/alert-merge-guide/merge-effect.png"
                      alt="合并效果说明"
                      class="merge-effect-img" />
                  </div>
                  <a slot="reference" class="merge-effect-link" @click.prevent>
                    <i class="el-icon-message-solid"></i> 合并效果说明
                  </a>
                </el-popover>
              </div>
            </el-form-item>
            <template v-if="form.alert_config.merge_enabled">
              <el-form-item>
                <span slot="label" class="merge-cycle-label">
                  合并周期
                  <el-tooltip content="高级设置" placement="top">
                    <button
                      type="button"
                      class="merge-gear-btn"
                      :class="{ 'is-active': mergeAdvancedOpen }"
                      :disabled="isView"
                      @click.prevent="toggleMergeAdvanced">
                      <i class="el-icon-setting"></i>
                    </button>
                  </el-tooltip>
                </span>
                <div class="merge-cycle-row">
                  <span class="frame-text">同类预警距首条发生不超过</span>
                  <el-input-number
                    v-model="form.alert_config.merge_window_seconds"
                    :min="1"
                    :max="600"
                    size="small"
                    controls-position="right"
                    style="width:110px;">
                  </el-input-number>
                  <span class="frame-text">秒，将合并为一条</span>
                </div>
                <div class="hint">系统默认 {{ defaultMergeWindowSeconds }} 秒，一般无需修改</div>
              </el-form-item>

              <template v-if="mergeAdvancedOpen">
                <el-form-item label="发送延迟基数">
                  <el-input-number
                    v-model="form.alert_config.merge_base_delay_seconds"
                    :min="0.5"
                    :max="60"
                    :step="0.5"
                    :precision="1"
                    size="small"
                    controls-position="right"
                    style="width:110px;">
                  </el-input-number>
                  <span class="frame-text">秒</span>
                  <div class="hint">默认 {{ defaultMergeBaseDelaySeconds }} 秒</div>
                </el-form-item>

                <el-form-item label="最大合并时长">
                  <el-input-number
                    v-model="form.alert_config.merge_max_duration_seconds"
                    :min="5"
                    :max="600"
                    size="small"
                    controls-position="right"
                    style="width:110px;">
                  </el-input-number>
                  <span class="frame-text">秒</span>
                  <div class="hint">默认 {{ defaultMergeMaxDurationSeconds }} 秒</div>
                </el-form-item>

                <el-form-item label="立即发送等级">
                  <el-select
                    v-model="form.alert_config.merge_immediate_levels"
                    multiple
                    collapse-tags
                    placeholder="默认全部参与合并"
                    style="width: 100%; max-width: 420px;">
                    <el-option
                      v-for="lv in alertLevels"
                      :key="lv.value"
                      :label="lv.label"
                      :value="lv.value">
                    </el-option>
                  </el-select>
                  <div class="hint">不选表示一至四级均参与合并；选中则该等级立即发送</div>
                </el-form-item>

                <el-form-item label="快速发送阈值">
                  <el-input-number
                    v-model="form.alert_config.merge_quick_send_threshold"
                    :min="2"
                    :max="100"
                    size="small"
                    controls-position="right"
                    style="width:110px;">
                  </el-input-number>
                  <span class="frame-text">条</span>
                  <div class="hint">默认 {{ defaultMergeQuickSendThreshold }} 条</div>
                </el-form-item>

                <el-form-item label="等级延迟系数">
                  <el-input-number
                    v-model="form.alert_config.merge_level_delay_factor"
                    :min="0"
                    :max="5"
                    :step="0.1"
                    :precision="1"
                    size="small"
                    controls-position="right"
                    style="width:110px;">
                  </el-input-number>
                  <span class="frame-text">秒/级</span>
                  <div class="hint">默认 {{ defaultMergeLevelDelayFactor }}</div>
                </el-form-item>
              </template>
            </template>
          </el-form>
        </div>

        <div v-if="form.skill_kind === 'llm'" class="form-section">
          <div class="info-box">
            <i class="el-icon-info"></i>
            多模态大模型技能仅生成预警截图，不生成预警视频；上方合并配置仍会生效。
          </div>
        </div>

        <div v-else class="form-section">
          <div class="section-head"><i class="el-icon-film"></i> 预警视频</div>

          <div class="info-box video-behavior-box">
            <i class="el-icon-info"></i>
            <div>
              <template v-if="!form.alert_config.merge_enabled">
                <strong>未开启合并：</strong>每条预警触发后<strong>立即</strong>生成视频，以该时刻为中心，前后各
                {{ videoBufferBefore }} / {{ videoBufferAfter }} 秒（默认
                {{ defaultVideoBeforeSeconds }} / {{ defaultVideoAfterSeconds }} 秒）。
              </template>
              <template v-else-if="form.alert_config.video_generate_time === 'after'">
                <strong>已开启合并 · 截取首条~末条：</strong>视频在<strong>合并组发送时</strong>一次性生成（非每条预警各生成），
                时间范围取首条至末条，前后各 {{ videoBufferBefore }} / {{ videoBufferAfter }} 秒；
                可设时长上限（超出时保留靠后片段）。
              </template>
              <template v-else>
                <strong>已开启合并 · 截取首条时刻：</strong>视频同样在<strong>合并组发送时</strong>一次性生成，
                但只取<strong>首条预警时刻</strong>为中心，前后各 {{ videoBufferBefore }} / {{ videoBufferAfter }} 秒
                （不含末条之后的画面）。
              </template>
            </div>
          </div>

          <el-form label-width="120px" size="small" :disabled="isView" class="video-advanced-form">
            <el-form-item v-if="form.alert_config.merge_enabled" label="视频截取范围">
              <el-radio-group v-model="form.alert_config.video_generate_time">
                <el-radio label="before">首条时刻</el-radio>
                <el-radio label="after">首条~末条</el-radio>
              </el-radio-group>
              <div class="hint">决定合并组发送时视频取哪段画面；两种模式都在发送时生成，不在每条预警时各生成</div>
            </el-form-item>

            <el-form-item
              v-if="form.alert_config.merge_enabled && form.alert_config.video_generate_time === 'after'"
              label="视频时长上限">
              <el-input-number
                v-model="form.alert_config.video_duration_limit_minutes"
                :min="1"
                :max="60"
                size="small"
                controls-position="right"
                style="width:110px;">
              </el-input-number>
              <span class="frame-text">分钟</span>
              <div class="hint">仅「首条~末条」模式且开启合并时后端会裁剪；默认 1 分钟</div>
            </el-form-item>

            <el-form-item label="视频缓冲范围">
              <div class="frame-box frame-box--inline">
                <span class="frame-text">预警前</span>
                <el-input-number
                  v-model="form.alert_config.video_before_seconds"
                  :min="0"
                  :max="300"
                  size="small"
                  controls-position="right"
                  style="width:100px;">
                </el-input-number>
                <span class="frame-text">秒 ~ 预警后</span>
                <el-input-number
                  v-model="form.alert_config.video_after_seconds"
                  :min="0"
                  :max="300"
                  size="small"
                  controls-position="right"
                  style="width:100px;">
                </el-input-number>
                <span class="frame-text">秒</span>
              </div>
              <div class="hint">
                在预警时间范围外额外保留的秒数；运行计划统一配置，默认
                {{ defaultVideoBeforeSeconds }} / {{ defaultVideoAfterSeconds }} 秒
              </div>
            </el-form-item>
          </el-form>
        </div>

        <!-- 智能复判 -->
        <div class="form-section">
          <div class="section-head"><i class="el-icon-cpu"></i> 智能复判</div>
          <div class="point-tip">
            <i class="el-icon-info"></i>
            开启后，该计划下所有点位派生的任务产生预警时，会自动调用复判技能做二次研判，过滤误报
          </div>
          <el-form label-width="100px" size="small" :disabled="isView">
            <el-form-item label="启用复判">
              <el-switch
                v-model="form.review_enabled"
                active-text="开启"
                inactive-text="关闭"
                :disabled="reviewHealthChecking || (!reviewLlmHealth.available && reviewLlmHealth.checked && !form.review_enabled)"
                @change="onReviewEnabledChange">
              </el-switch>
              <span v-if="reviewHealthChecking" class="review-health review-health--checking">
                <i class="el-icon-loading"></i> 正在检测复判大模型可用性…
              </span>
              <span v-else-if="reviewLlmHealth.checked && !reviewLlmHealth.available" class="review-health review-health--error">
                <i class="el-icon-warning"></i> 复判大模型当前不可用，无法开启
                <el-button type="text" size="mini" @click="checkReviewLlmHealth(false)">重新检测</el-button>
              </span>
              <span v-else-if="reviewLlmHealth.checked && form.review_enabled" class="review-health review-health--ok">
                <i class="el-icon-success"></i> 复判大模型可用
              </span>
              <div v-if="reviewLlmHealth.checked && !reviewLlmHealth.available && reviewLlmHealth.detail" class="hint review-health__detail">
                {{ reviewLlmHealth.detail }}
              </div>
            </el-form-item>
            <el-form-item v-if="form.review_enabled" label="复判技能" required>
              <el-select
                v-model="form.review_skill_class_id"
                filterable
                placeholder="请选择复判技能"
                style="width: 100%; max-width: 420px;">
                <el-option
                  v-for="s in reviewSkills"
                  :key="s.id"
                  :label="s.skill_name"
                  :value="s.id">
                  <div class="skill-option">
                    <span class="skill-option__name">{{ s.skill_name }}</span>
                    <el-tag v-if="s.llm_model" size="mini" type="info" effect="plain">{{ s.llm_model }}</el-tag>
                  </div>
                </el-option>
              </el-select>
              <div v-if="!reviewSkills.length" class="hint">
                暂无可用复判技能，请先在「技能管理 · 多模态复判」中创建并发布复判技能
              </div>
              <div v-else class="hint">复判技能会自动分析预警内容，判断是否为误报</div>
            </el-form-item>
          </el-form>
        </div>
      </div>
    </div>

    <div class="drawer-footer">
      <el-button @click="onFooterClose">
        {{ isView ? '关闭' : (saveJobRunning ? '后台运行并关闭' : '取消') }}
      </el-button>
      <template v-if="!isView">
        <el-button v-if="step > 0" :disabled="submitting" @click="prevStep">上一步</el-button>
        <el-button v-if="step < 2" type="primary" :disabled="submitting" @click="nextStep">下一步</el-button>
        <el-button v-else type="primary" :loading="submitting" :disabled="submitting" @click="submit">确定</el-button>
      </template>
    </div>

    <fence-drawer
      :visible.sync="fenceVisible"
      :init-fence="fenceEditing"
      :camera-id="currentFenceCam ? currentFenceCam.camera_id : null"
      :allow-polygon="true"
      :allow-tripwire="skillNeedsTripwire"
      :allow-count-line="true"
      :line-fields="lineDrawFields"
      :max-regions="fenceMaxRegions"
      :extra-hint="fenceExtraHint"
      :bindable-nodes="fenceBindableNodes"
      :default-ratio="fenceDefaultRatio"
      :node-default-ratios="fenceNodeDefaultRatios"
      @confirm="onFenceConfirm">
    </fence-drawer>

    <el-dialog
      :title="saveProgressTitle"
      :visible.sync="saveProgressVisible"
      width="420px"
      append-to-body
      :close-on-click-modal="false"
      :close-on-press-escape="true"
      :show-close="true"
      custom-class="run-plan-save-progress-dialog"
      @close="onSaveProgressDialogClose">
      <div class="save-progress">
        <el-progress
          :percentage="saveProgress.percent"
          :status="saveProgressStatus"
          :stroke-width="14">
        </el-progress>
        <p class="save-progress__msg">{{ saveProgress.message || '准备中...' }}</p>
        <p v-if="saveProgress.total > 0" class="save-progress__count">
          {{ saveProgress.current }}/{{ saveProgress.total }}
        </p>
        <p v-if="saveProgress.error" class="save-progress__error">{{ saveProgress.error }}</p>
        <p v-if="saveJobRunning" class="save-progress__hint">关闭后任务会继续，可在列表页查看进度</p>
      </div>
      <span slot="footer">
        <el-button v-if="saveJobRunning" type="primary" plain @click="backgroundSave">后台运行</el-button>
        <el-button v-if="saveProgress.status === 'failed'" type="primary" @click="saveProgressVisible = false">关闭</el-button>
      </span>
    </el-dialog>
  </el-drawer>
</template>

<script>
import { runPlanAPI, skillAPI, modelAPI, taskReviewAPI, formatApiError } from '@/components/service/VisionAIService.js';
import { assetAPI } from '@/components/service/AssetService.js';
import { pullPointStatusText, categorizeRowStatus } from '../../deviceManagement/assetStreamStatus.js';
import { saveActiveSaveJob } from './runPlanSaveJob.js';
import FenceDrawer from './FenceDrawer.vue';
import FencePreview from './FencePreview.vue';
import ChannelTreePanel from './ChannelTreePanel.vue';

const DEFAULT_LINE_DRAW_FIELDS = [
  { key: 'count_line', label: '过线计数线', hint: '先点两个端点，再点第三下标出参考侧', required: false, sideKey: 'enter_point' },
  { key: 'bypass_line', label: '绕行线', hint: '可选', required: false, sideKey: 'bypass_point' }
];

/** 与后端 TrackerService.TRACKING_ALGORITHMS 保持一致 */
const TRACKING_ALGORITHM_OPTIONS = [
  { value: 'sort', label: 'SORT' },
  { value: 'linecross', label: '过线跟踪' },
  { value: 'bytetrack', label: 'ByteTrack' },
  { value: 'botsort', label: 'BoT-SORT' },
  { value: 'ocsort', label: 'OC-SORT' },
  { value: 'fasttrack', label: 'FastTracker' },
  { value: 'deepocsort', label: 'Deep OC-SORT' },
  { value: 'tracktrack', label: 'TrackTrack' }
];

function normalizeImmediateLevels(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(Number).filter(n => !isNaN(n));
  return String(val).split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
}

function defaultAlertConfig() {
  return {
    merge_enabled: true,
    merge_window_seconds: 30,
    merge_base_delay_seconds: 4,
    merge_max_duration_seconds: 60,
    merge_immediate_levels: [],
    merge_quick_send_threshold: 10,
    merge_level_delay_factor: 0.5,
    video_generate_time: 'after',
    video_duration_limit_minutes: 1,
    video_before_seconds: 2,
    video_after_seconds: 2
  };
}

function normalizeRunCycle(cycle) {
  const base = defaultForm().run_cycle;
  const src = Object.assign({}, base, cycle || {});
  const periods = Array.isArray(src.periods) ? src.periods : [];
  const complete = periods.filter(p => p && p.start && p.end);
  src.periods = complete.length
    ? complete.map(p => ({ start: p.start, end: p.end }))
    : [{ start: '', end: '' }];
  if (!src.weekdays || !src.weekdays.length) src.weekdays = [1, 2, 3, 4, 5, 6, 7];
  return src;
}

function defaultForm() {
  return {
    analysis_resource: 'cloud',
    skill_ref: '',
    skill_kind: 'visual',
    skill_class_id: '',
    llm_skill_id: '',
    skill_name: '',
    enabled: true,
    run_cycle: {
      type: 'loop',
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      periods: [{ start: '', end: '' }]
    },
    frame_extraction: {
      interval_seconds: 1,
      frames: 1,
      rtsp_streaming: { enabled: false }
    },
    skill_params: {},
    required_models: [],
    required_model_versions: [],
    tracking_algorithm: '',
    alert_name: '',
    alert_level: '',
    alert_config: defaultAlertConfig(),
    review_enabled: false,
    review_skill_class_id: null,
    cameras: [],
    show_outside_fence: true
  };
}

export default {
  name: 'RunPlanCreateDrawer',
  components: { FenceDrawer, FencePreview, ChannelTreePanel },
  props: {
    visible: { type: Boolean, default: false },
    editPlan: { type: Object, default: null },
    mode: { type: String, default: 'create' }
  },
  data() {
    return {
      innerVisible: this.visible,
      step: 0,
      stepLabels: ['基本信息', '运行参数', '预警规则'],
      submitting: false,
      form: defaultForm(),
      resultStreams: [],
      skillOptions: [],
      skillParamFields: [],
      skillDefaultParamKeys: [],
      skillParamsReady: false,
      skillParamsLoading: false,
      skillDefaultModelName: '',
      skillDefaultModels: [],
      skillSupportsTracking: false,
      skillDefaultTrackingAlgorithm: 'sort',
      trackingAlgorithmOptions: TRACKING_ALGORITHM_OPTIONS,
      modelOptions: [],
      modelOptionsLoading: false,
      modelFilterQuery: '',
      modelFilterTimer: null,
      capturingRef: {},
      uploadingRef: {},
      refPreviewBlobs: {},
      skillNeedsFence: true,
      skillNeedsTripwire: false,
      lineDrawFields: DEFAULT_LINE_DRAW_FIELDS.map(f => Object.assign({}, f)),
      skillDeclaredLineFields: [],
      fenceRequired: false,
      // 仅 Array<ROI> 允许多块围栏；单个 ROI 固定 1 块，不因「用于节点」数量放开
      fenceMultipleRoi: true,
      fenceBindableNodes: [],
      fenceDefaultRatio: null,
      fenceNodeDefaultRatios: {},
      currentFenceCam: null,
      fenceVisible: false,
      fenceEditing: null,
      weekDays: [
        { label: '一', value: 1 }, { label: '二', value: 2 }, { label: '三', value: 3 },
        { label: '四', value: 4 }, { label: '五', value: 5 }, { label: '六', value: 6 },
        { label: '日', value: 7 }
      ],
      alertLevels: [
        { label: '一级预警', value: 1, short: '最高', tagType: 'danger' },
        { label: '二级预警', value: 2, short: '高', tagType: 'warning' },
        { label: '三级预警', value: 3, short: '中', tagType: '' },
        { label: '四级预警', value: 4, short: '低', tagType: 'info' }
      ],
      alertConfigDefaults: null,
      alertNameTouched: false,
      mergeAdvancedOpen: false,
      reviewSkills: [],
      reviewHealthChecking: false,
      reviewLlmHealth: { checked: false, available: true, detail: '' },
      pointStatusMap: {},
      saveProgressVisible: false,
      saveProgressTimer: null,
      saveWaitResolve: null,
      saveBackgrounded: false,
      saveProgress: {
        job_id: '',
        status: '',
        phase: '',
        message: '',
        current: 0,
        total: 0,
        percent: 0,
        error: null,
        op: '',
        plan_id: null
      }
    };
  },
  beforeDestroy() {
    if (this.modelFilterTimer) clearTimeout(this.modelFilterTimer);
    this.stopSaveProgressPoll();
  },
  computed: {
    saveJobRunning() {
      const s = this.saveProgress.status;
      return !!(this.saveProgress.job_id && (s === 'pending' || s === 'running' || this.submitting));
    },
    saveProgressTitle() {
      if (this.saveProgress.status === 'failed') return '保存失败';
      if (this.saveProgress.status === 'done') return '保存完成';
      return this.isEdit ? '正在更新运行计划' : '正在创建运行计划';
    },
    saveProgressStatus() {
      if (this.saveProgress.status === 'failed') return 'exception';
      if (this.saveProgress.status === 'done') return 'success';
      return undefined;
    },
    defaultMergeWindowSeconds() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.merge_window_seconds;
    },
    defaultMergeBaseDelaySeconds() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.merge_base_delay_seconds;
    },
    defaultMergeMaxDurationSeconds() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.merge_max_duration_seconds;
    },
    defaultMergeQuickSendThreshold() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.merge_quick_send_threshold;
    },
    defaultMergeLevelDelayFactor() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.merge_level_delay_factor;
    },
    defaultVideoBeforeSeconds() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.video_before_seconds;
    },
    defaultVideoAfterSeconds() {
      const cfg = this.alertConfigDefaults || defaultAlertConfig();
      return cfg.video_after_seconds;
    },
    videoBufferBefore() {
      const v = this.form.alert_config.video_before_seconds;
      return v !== undefined && v !== null && v !== '' ? v : this.defaultVideoBeforeSeconds;
    },
    videoBufferAfter() {
      const v = this.form.alert_config.video_after_seconds;
      return v !== undefined && v !== null && v !== '' ? v : this.defaultVideoAfterSeconds;
    },
    isEdit() {
      return this.mode === 'edit' && !!(this.editPlan && this.editPlan.plan_id);
    },
    isView() {
      return this.mode === 'view';
    },
    showModelSelect() {
      return this.form.skill_kind !== 'llm' && !!(this.form.skill_class_id || this.form.skill_ref);
    },
    showTrackingSelect() {
      return this.showModelSelect && !!this.skillSupportsTracking;
    },
    availableModelOptions() {
      const map = {};
      (this.modelOptions || []).forEach(m => {
        if (m && m.name) map[m.name] = m;
      });
      (this.skillDefaultModels || []).forEach(name => {
        if (name && !map[name]) map[name] = { name, version: '' };
      });
      (this.form.required_models || []).forEach(name => {
        if (name && !map[name]) map[name] = { name, version: '' };
      });
      return Object.keys(map).sort().map(k => map[k]);
    },
    modelCountHint() {
      const need = (this.skillDefaultModels || []).length;
      const got = (this.form.required_models || []).length;
      if (!need) return '';
      if (!got) return `（本技能默认需要 ${need} 个模型）`;
      if (got !== need) return `（默认 ${need} 个，当前 ${got} 个）`;
      return '';
    },
    drawerTitle() {
      if (this.isView) return '查看运行计划';
      if (this.isEdit) return '编辑运行计划';
      return '创建运行计划';
    },
    fenceMaxRegions() {
      // 0 不限制（仅 Array<ROI>）；单个 ROI 固定 1
      return this.fenceMultipleRoi ? 0 : 1;
    },
    fenceExtraHint() {
      if ((this.fenceBindableNodes || []).length < 2) return '';
      return '本技能有多个节点接到了电子围栏。要么都不选「用于节点」（大家共用），要么每个接到的节点都指定一块；只指定其中一个时，其他接到的节点会拿不到围栏。';
    },
    rtspStreamingEnabled: {
      get() {
        this.ensureRtspStreamingConfig();
        return !!(this.form.frame_extraction.rtsp_streaming && this.form.frame_extraction.rtsp_streaming.enabled);
      },
      set(val) {
        this.ensureRtspStreamingConfig();
        this.$set(this.form.frame_extraction.rtsp_streaming, 'enabled', !!val);
      }
    },
    isPersonCountSkill() {
      const selected = (this.skillOptions || []).find(item => item.ref === this.form.skill_ref);
      const code = selected && selected.name ? selected.name : '';
      const title = String((selected && (selected.name_zh || selected.label)) || this.form.skill_name || '');
      if (code === 'person_count_guanlong' || code === 'person_count_guanlong_double' || title.indexOf('罐笼') >= 0) return false;
      if (code) return code === 'person_count_detector26';
      return title.indexOf('人流量检测') >= 0;
    },
    showDetectionBoxes: {
      get() {
        return !!(this.form.frame_extraction && this.form.frame_extraction.show_detection_boxes);
      },
      set(val) {
        if (!this.form.frame_extraction) this.$set(this.form, 'frame_extraction', {});
        this.$set(this.form.frame_extraction, 'show_detection_boxes', !!val);
      }
    },
    hasImageSkillParam() {
      return (this.skillParamFields || []).some(p => p && p.type === 'image');
    },
    showDrawSection() {
      return this.form.skill_kind !== 'llm' && !!this.form.skill_ref;
    },
    requiredLineFields() {
      return (this.skillDeclaredLineFields || []).filter(f => f && f.required);
    }
  },
  watch: {
    visible(v) {
      this.innerVisible = v;
      if (v) this.init();
    },
    innerVisible(v) {
      this.$emit('update:visible', v);
    },
    // 点位列表变化（回到上一步删/换摄像头）时，同步围栏预览所选点位，避免残留旧摄像头画面
    'form.cameras'(cams) {
      const cur = this.currentFenceCam;
      const match = cur && cams.find(c => String(c.camera_id) === String(cur.camera_id));
      this.currentFenceCam = match || cams[0] || null;
    }
  },
  created() {
    this.loadSkills();
  },
  methods: {
    goStep(i) {
      if (i < this.step) this.step = i;
    },
    async loadSkills() {
      try {
        this.skillOptions = await skillAPI.fetchRunPlanSkillOptions();
      } catch (e) {
        console.warn('加载技能选项失败', e);
        this.skillOptions = [];
      }
    },
    kindTagType(kind) {
      // 视觉技能用 Element 默认蓝色标签（''），注意空串是 falsy，不能用 || 兜底
      return { visual: '', graph: 'success', llm: 'warning' }[kind] || '';
    },
    ensureRtspStreamingConfig() {
      if (!this.form.frame_extraction.rtsp_streaming) {
        this.$set(this.form.frame_extraction, 'rtsp_streaming', { enabled: false });
      }
    },
    copyStreamUrl(text) {
      const value = String(text || '');
      if (!value) return;
      const done = () => this.$message.success('已复制');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(() => this.copyStreamUrlFallback(value, done));
        return;
      }
      this.copyStreamUrlFallback(value, done);
    },
    copyStreamUrlFallback(value, done) {
      const input = document.createElement('textarea');
      input.value = value;
      input.setAttribute('readonly', 'readonly');
      input.style.position = 'fixed';
      input.style.left = '-9999px';
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        done();
      } catch (e) {
        this.$message.warning('复制失败，请手动选择地址');
      }
      document.body.removeChild(input);
    },
    async init() {
      this.step = 0;
      this.alertNameTouched = false;
      this.mergeAdvancedOpen = false;
      // 每次打开抽屉都重新拉取技能选项，避免会话期内技能改名后仍显示旧名字
      await this.loadSkills();
      await this.loadAlertDefaults();
      this.loadReviewSkills();
      this.loadPointStatuses();
      this.reviewLlmHealth = { checked: false, available: true, detail: '' };
      // 查看模式不需要探测大模型，仅创建/编辑时校验
      if (!this.isView) this.checkReviewLlmHealth(false);
      const baseAlertConfig = this.alertConfigDefaults || defaultAlertConfig();
      if (this.isEdit || this.isView) {
        const p = this.editPlan;
        this.resultStreams = Array.isArray(p.result_streams) ? p.result_streams : [];
        const kind = p.skill_kind || 'visual';
        const skillRef = kind === 'llm'
          ? (p.llm_skill_id ? 'llm:' + p.llm_skill_id : '')
          : (p.skill_class_id ? 'sc:' + p.skill_class_id : '');
        const alertConfig = Object.assign({}, baseAlertConfig, p.alert_config || {});
        alertConfig.merge_immediate_levels = normalizeImmediateLevels(alertConfig.merge_immediate_levels);
        this.form = Object.assign(defaultForm(), {
          analysis_resource: p.analysis_resource || 'cloud',
          skill_ref: skillRef,
          skill_kind: kind,
          skill_class_id: p.skill_class_id || '',
          llm_skill_id: p.llm_skill_id || '',
          skill_name: p.skill_name || '',
          enabled: p.enabled !== false,
          run_cycle: normalizeRunCycle(p.run_cycle),
          frame_extraction: Object.assign(defaultForm().frame_extraction, p.frame_extraction || {}),
          skill_params: Object.assign({}, p.skill_params || {}),
          required_models: Array.isArray(p.required_models)
            ? p.required_models.map(n => String(n || '').trim()).filter(Boolean)
            : [],
          required_model_versions: [],
          tracking_algorithm: (p.skill_params && p.skill_params.tracking_algorithm)
            ? String(p.skill_params.tracking_algorithm)
            : '',
          alert_name: p.alert_name || '',
          alert_level: p.alert_level || '',
          alert_config: alertConfig,
          review_enabled: !!(p.review_enabled || alertConfig.review_enabled),
          review_skill_class_id: p.review_skill_class_id || alertConfig.review_skill_class_id || null,
          cameras: JSON.parse(JSON.stringify(p.cameras || [])),
          show_outside_fence: !(p.cameras || []).some(c => c.fence && c.fence.show_outside_fence === false)
        });
        this.alertNameTouched = true;
        if (kind !== 'llm' && p.skill_class_id) this.loadSkillParams(p.skill_class_id, true);
        else this.resetModelSelection();
      } else {
        this.resultStreams = [];
        this.form = defaultForm();
        const alertConfig = Object.assign({}, baseAlertConfig);
        alertConfig.merge_immediate_levels = normalizeImmediateLevels(alertConfig.merge_immediate_levels);
        this.form.alert_config = alertConfig;
        this.skillParamFields = [];
        this.skillParamsReady = false;
        this.skillParamsLoading = false;
        this.skillNeedsFence = true;
        this.skillNeedsTripwire = false;
        this.lineDrawFields = DEFAULT_LINE_DRAW_FIELDS.map(f => Object.assign({}, f));
        this.skillDeclaredLineFields = [];
        this.fenceRequired = false;
        this.fenceMultipleRoi = true;
        this.fenceBindableNodes = [];
        this.fenceDefaultRatio = null;
        this.fenceNodeDefaultRatios = {};
      }
      this.ensureRtspStreamingConfig();
      this.currentFenceCam = this.form.cameras[0] || null;
    },
    async loadAlertDefaults() {
      try {
        const res = await runPlanAPI.getDefaults();
        const payload = res.data || {};
        const cfg = (payload.data && payload.data.alert_config) || payload.alert_config;
        this.alertConfigDefaults = Object.assign(defaultAlertConfig(), cfg || {});
      } catch (e) {
        console.warn('加载预警默认配置失败', e);
        this.alertConfigDefaults = defaultAlertConfig();
      }
    },
    async loadReviewSkills() {
      try {
        const res = await taskReviewAPI.getAvailableReviewSkills();
        const payload = res.data || {};
        this.reviewSkills = payload.skills || [];
      } catch (e) {
        console.warn('加载复判技能失败', e);
        this.reviewSkills = [];
      }
    },
    // 检测复判大模型是否可用；不可用时自动关闭已开启的复判。
    // notify=true 时（用户手动开启触发）会弹提示，静默初始化时不弹。
    async checkReviewLlmHealth(notify) {
      if (this.reviewHealthChecking) return this.reviewLlmHealth.available;
      this.reviewHealthChecking = true;
      try {
        const res = await taskReviewAPI.checkReviewLlmHealth();
        const data = (res && res.data) || {};
        const available = data.available !== false;
        this.reviewLlmHealth = { checked: true, available, detail: data.detail || '' };
        if (!available && this.form.review_enabled) {
          this.form.review_enabled = false;
          this.form.review_skill_class_id = null;
          this.$message.warning('复判大模型当前不可用，已自动关闭智能复判');
        } else if (!available && notify) {
          this.$message.warning('复判大模型当前不可用，暂无法开启智能复判');
        }
        return available;
      } catch (e) {
        // 探测失败按“未知即放行”处理，不阻断配置
        this.reviewLlmHealth = { checked: false, available: true, detail: '' };
        return true;
      } finally {
        this.reviewHealthChecking = false;
      }
    },
    async onReviewEnabledChange(val) {
      if (!val) return;
      const available = await this.checkReviewLlmHealth(true);
      if (!available) this.form.review_enabled = false;
    },
    async loadPointStatuses() {
      // 复用「点位管理」的真实点位状态（在线/拉流中/推流中/未拉流/离线），
      // 替代组织树里不可靠的 GB28181 ON/OFF，避免已选点位误显示为“离线”。
      try {
        const data = await assetAPI.fetchPoints({ page: 1, pageSize: 2000 });
        const rows = (data && data.list) || [];
        const map = {};
        rows.forEach(r => {
          const cid = r.channelId || r.id;
          if (cid != null) map[String(cid)] = r;
        });
        this.pointStatusMap = map;
      } catch (e) {
        console.warn('加载点位状态失败', e);
        this.pointStatusMap = {};
      }
    },
    /** 已选点位的真实状态：优先取点位管理数据，缺失时回退组织树在线态 */
    cameraStatusInfo(c) {
      const row = this.pointStatusMap[String(c.camera_id)];
      if (row) {
        const text = row.status || pullPointStatusText(row);
        return { text, cat: categorizeRowStatus(row) };
      }
      return { text: c.online ? '在线' : '离线', cat: c.online ? 'active' : 'offline' };
    },
    onAlertNameInput() {
      this.alertNameTouched = true;
    },
    toggleMergeAdvanced() {
      this.mergeAdvancedOpen = !this.mergeAdvancedOpen;
    },
    ensureAlertNameDefault() {
      if (!this.alertNameTouched && !this.form.alert_name && this.form.skill_name) {
        this.form.alert_name = this.form.skill_name;
      }
    },
    onChannelTreeClick(channel) {
      if (this.isView) return;
      if (this.isSelected(channel)) {
        this.removeSelected(channel);
      } else {
        this.form.cameras.push({
          camera_id: channel.camera_id,
          camera_name: channel.camera_name,
          online: !!channel.online,
          fence: null
        });
      }
    },
    toggleWeekday(v) {
      const arr = this.form.run_cycle.weekdays;
      const i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1); else arr.push(v);
    },
    addPeriod() {
      if (this.form.run_cycle.periods.length < 5) {
        this.form.run_cycle.periods.push({ start: '', end: '' });
      }
    },
    removePeriod(i) {
      this.form.run_cycle.periods.splice(i, 1);
    },
    isSelected(pt) {
      return this.form.cameras.some(c => String(c.camera_id) === String(pt.camera_id));
    },
    togglePoint(pt, checked) {
      if (checked) {
        if (!this.isSelected(pt)) {
          this.form.cameras.push({ camera_id: pt.camera_id, camera_name: pt.camera_name, online: !!pt.online, fence: null });
        }
      } else {
        this.removeSelected(pt);
      }
    },
    removeSelected(pt) {
      const i = this.form.cameras.findIndex(c => String(c.camera_id) === String(pt.camera_id));
      if (i >= 0) this.form.cameras.splice(i, 1);
    },
    clearSelected() {
      this.form.cameras = [];
    },
    onSkillChange(ref) {
      const s = this.skillOptions.find(o => o.ref === ref);
      if (!s) {
        this.form.skill_name = '';
        this.resetModelSelection();
        this.skillNeedsFence = true;
        this.skillNeedsTripwire = false;
        this.lineDrawFields = DEFAULT_LINE_DRAW_FIELDS.map(f => Object.assign({}, f));
        this.skillDeclaredLineFields = [];
        this.fenceRequired = false;
        this.fenceMultipleRoi = true;
        this.fenceBindableNodes = [];
        this.fenceDefaultRatio = null;
        this.fenceNodeDefaultRatios = {};
        if (!this.alertNameTouched) this.form.alert_name = '';
        return;
      }
      this.form.skill_kind = s.kind === 'llm' ? 'llm' : (s.kind === 'graph' ? 'graph' : 'visual');
      this.form.skill_name = s.label;
      if (!this.alertNameTouched) {
        this.form.alert_name = s.label || '';
      }
      if (s.kind === 'llm') {
        this.form.llm_skill_id = s.llm_skill_id;
        this.form.skill_class_id = '';
        this.form.skill_params = {};
        this.resetModelSelection();
        this.skillParamFields = [];
        this.skillParamsReady = true;
        this.skillParamsLoading = false;
        this.skillNeedsFence = false;
        this.skillNeedsTripwire = false;
        this.lineDrawFields = DEFAULT_LINE_DRAW_FIELDS.map(f => Object.assign({}, f));
        this.skillDeclaredLineFields = [];
        this.fenceRequired = false;
        this.fenceMultipleRoi = true;
        this.fenceBindableNodes = [];
        this.fenceDefaultRatio = null;
        this.fenceNodeDefaultRatios = {};
      } else {
        this.form.skill_class_id = s.skill_class_id;
        this.form.llm_skill_id = '';
        this.form.required_models = [];
        this.form.required_model_versions = [];
        this.form.tracking_algorithm = '';
        this.loadSkillParams(s.skill_class_id, false);
      }
    },
    resetModelSelection() {
      this.skillDefaultModelName = '';
      this.skillDefaultModels = [];
      this.skillSupportsTracking = false;
      this.skillDefaultTrackingAlgorithm = 'sort';
      this.form.required_models = [];
      this.form.required_model_versions = [];
      this.form.tracking_algorithm = '';
      this.modelFilterQuery = '';
    },
    trackingAlgorithmLabel(value) {
      const v = String(value || '').trim().toLowerCase();
      const hit = (this.trackingAlgorithmOptions || []).find(o => o.value === v);
      return hit ? hit.label : (v || 'SORT');
    },
    onTrackingAlgorithmClear() {
      this.form.tracking_algorithm = '';
    },
    applySkillTrackingConfig(detail, keepSelection) {
      const params = (detail && detail.default_config && detail.default_config.params) || {};
      this.skillSupportsTracking = Object.prototype.hasOwnProperty.call(params, 'enable_default_sort_tracking')
        && !!params.enable_default_sort_tracking;
      const raw = String(params.tracking_algorithm || 'sort').trim().toLowerCase();
      const known = (this.trackingAlgorithmOptions || []).some(o => o.value === raw);
      this.skillDefaultTrackingAlgorithm = known ? raw : 'sort';
      if (!keepSelection) {
        this.form.tracking_algorithm = '';
      } else if (this.form.tracking_algorithm) {
        const selected = String(this.form.tracking_algorithm).trim().toLowerCase();
        this.form.tracking_algorithm = (this.trackingAlgorithmOptions || []).some(o => o.value === selected)
          ? selected
          : '';
      }
    },
    modelOptionLabel(m) {
      if (!m || !m.name) return '';
      const ver = m.version != null && m.version !== '' ? String(m.version) : '';
      return ver ? `${m.name}/V${ver}` : m.name;
    },
    modelVersionText(version) {
      return version != null && version !== '' ? String(version).trim() : '';
    },
    modelVersionOf(name) {
      const n = String(name || '').trim();
      const hit = (this.modelOptions || []).find(m => m && m.name === n);
      return hit ? this.modelVersionText(hit.version) : '';
    },
    selectedModelLabel(name, idx) {
      const ver = this.modelVersionText((this.form.required_model_versions || [])[idx])
        || this.modelVersionOf(name);
      return ver ? `${name}/V${ver}` : name;
    },
    isModelSelected(model) {
      const name = String((model && model.name) || model || '').trim();
      if (!name) return false;
      const version = model && typeof model === 'object' ? this.modelVersionText(model.version) : '';
      return (this.form.required_models || []).some((selected, idx) => {
        if (selected !== name) return false;
        if (!version) return true;
        const selectedVersion = this.modelVersionText((this.form.required_model_versions || [])[idx])
          || this.modelVersionOf(selected);
        return !selectedVersion || selectedVersion === version;
      });
    },
    addRequiredModel(model) {
      const item = model && typeof model === 'object' ? model : { name: model, version: '' };
      const n = String(item.name || '').trim();
      if (!n || this.isView) return;
      if (this.isModelSelected(item)) {
        this.$message.info('该模型已在已选列表中，请调整顺序或先移除');
        return;
      }
      this.form.required_models.push(n);
      if (!Array.isArray(this.form.required_model_versions)) this.form.required_model_versions = [];
      this.form.required_model_versions.push(this.modelVersionText(item.version) || this.modelVersionOf(n));
    },
    removeRequiredModel(index) {
      if (this.isView) return;
      if (index < 0 || index >= this.form.required_models.length) return;
      this.form.required_models.splice(index, 1);
      if (Array.isArray(this.form.required_model_versions)) {
        this.form.required_model_versions.splice(index, 1);
      }
    },
    moveRequiredModel(index, delta) {
      if (this.isView) return;
      const list = this.form.required_models;
      const target = index + delta;
      if (index < 0 || index >= list.length || target < 0 || target >= list.length) return;
      const tmp = list[index];
      this.$set(list, index, list[target]);
      this.$set(list, target, tmp);
      const versions = this.form.required_model_versions || [];
      const versionTmp = versions[index];
      this.$set(versions, index, versions[target]);
      this.$set(versions, target, versionTmp);
    },
    clearRequiredModels() {
      if (this.isView) return;
      this.form.required_models = [];
      this.form.required_model_versions = [];
    },
    syncRequiredModelVersions(keepExisting) {
      const names = this.form.required_models || [];
      const saved = this.modelVersionText(this.form.skill_params && this.form.skill_params.model_version);
      const current = this.form.required_model_versions || [];
      this.form.required_model_versions = names.map((name, idx) => {
        const listed = this.modelVersionOf(name);
        if (listed) return listed;
        if (keepExisting && this.modelVersionText(current[idx])) return this.modelVersionText(current[idx]);
        if (idx === 0 && saved) return saved;
        return '';
      });
    },
    applySelectedModelVersion() {
      const names = this.form.required_models || [];
      if (!names.length) return;
      const ver = this.modelVersionText((this.form.required_model_versions || [])[0])
        || this.modelVersionOf(names[0]);
      if (!ver) return;
      if (!this.form.skill_params || typeof this.form.skill_params !== 'object') {
        this.form.skill_params = {};
      }
      this.$set(this.form.skill_params, 'model_version', ver);
    },
    /** 模型名与技能默认一致时仍保存版本；名字也一致且版本未改时不写模型覆盖 */
    normalizeRequiredModelsForSave() {
      const selected = (this.form.required_models || [])
        .map(n => String(n || '').trim())
        .filter(Boolean);
      if (!selected.length) return [];
      const defaults = this.skillDefaultModels || [];
      const versions = this.form.required_model_versions || [];
      const defaultVersion = this.modelVersionText(
        this.form.skill_params && this.form.skill_params.model_version
      );
      const versionsMatchDefault = selected.every((name, i) => {
        const selectedVersion = this.modelVersionText(versions[i]) || this.modelVersionOf(name);
        const fallback = i === 0 ? defaultVersion : this.modelVersionOf(name);
        return !selectedVersion || !fallback || selectedVersion === fallback;
      });
      if (
        defaults.length
        && selected.length === defaults.length
        && selected.every((n, i) => n === defaults[i])
        && versionsMatchDefault
      ) {
        return [];
      }
      return selected;
    },
    onModelFilterInput(query) {
      if (this.modelFilterTimer) clearTimeout(this.modelFilterTimer);
      this.modelFilterTimer = setTimeout(() => {
        this.loadModelOptions(query);
      }, 280);
    },
    async ensureModelOptions() {
      if ((this.modelOptions || []).length) return;
      await this.loadModelOptions(this.modelFilterQuery);
    },
    async loadModelOptions(query) {
      this.modelOptionsLoading = true;
      try {
        const q = String(query != null ? query : this.modelFilterQuery || '').trim();
        const pageSize = 100; // 后端 /models/list 的 limit 上限
        const collected = [];
        let page = 1;
        let total = Infinity;
        while (collected.length < total) {
          const params = { page, limit: pageSize };
          if (q) params.name = q;
          const res = await modelAPI.getModelList(params);
          const payload = (res && res.data) || {};
          const list = Array.isArray(payload.data) ? payload.data : [];
          list.forEach(m => {
            if (m && m.name) collected.push({ id: m.id, name: m.name, version: m.version });
          });
          const reported = Number(payload.total);
          total = Number.isFinite(reported) && reported >= 0 ? reported : collected.length;
          if (!list.length || list.length < pageSize) break;
          page += 1;
          if (page > 200) break;
        }
        this.modelOptions = collected;
        this.syncRequiredModelVersions(true);
      } catch (e) {
        console.warn('加载模型列表失败', e);
      } finally {
        this.modelOptionsLoading = false;
      }
    },
    applySkillDefaultModels(detail, keepSelection) {
      const cfg = (detail && detail.default_config) || {};
      const fromCfg = Array.isArray(cfg.required_models)
        ? cfg.required_models.map(n => String(n || '').trim()).filter(Boolean)
        : [];
      const fromInfo = Array.isArray(detail && detail.model_info)
        ? detail.model_info.map(pair => {
          if (Array.isArray(pair) && pair.length >= 2) return String(pair[1] || '').trim();
          if (pair && typeof pair === 'object') return String(pair.name || '').trim();
          return '';
        }).filter(Boolean)
        : [];
      const names = fromCfg.length ? fromCfg : fromInfo;
      this.skillDefaultModels = names;
      this.skillDefaultModelName = names[0] || '';
      // 编辑回填已有覆盖时保留；新建或无覆盖时用技能默认顺序预填展示
      if (!keepSelection || !(this.form.required_models || []).length) {
        this.form.required_models = names.slice();
        this.form.required_model_versions = [];
      }
      this.syncRequiredModelVersions(!!keepSelection);
      this.ensureModelOptions();
      this.applySkillTrackingConfig(detail, !!keepSelection);
    },
    getSkillParamType(value) {
      if (Array.isArray(value)) return 'array';
      if (typeof value === 'boolean') return 'boolean';
      if (typeof value === 'object' && value !== null) return 'object';
      if (typeof value === 'number') return 'number';
      return 'string';
    },
    formatParamValue(value) {
      if (Array.isArray(value)) return value.join(', ');
      if (typeof value === 'object' && value !== null) return JSON.stringify(value, null, 2);
      return value;
    },
    getNumberStep(value) {
      if (Number.isInteger(value)) return 1;
      const decimalPart = String(value).split('.')[1];
      if (!decimalPart) return 1;
      if (decimalPart.length === 1) return 0.01;
      return Math.pow(0.1, decimalPart.length);
    },
    getNumberPrecision(value) {
      if (Number.isInteger(value)) return 0;
      const decimalPart = String(value).split('.')[1];
      if (!decimalPart) return 0;
      return decimalPart.length === 1 ? 2 : decimalPart.length;
    },
    async loadSkillParams(id, keepValues) {
      this.skillParamsLoading = true;
      try {
        const res = await skillAPI.getAITaskSkillDetail(id);
        const payload = res.data || {};
        const detail = payload.data !== undefined ? payload.data : payload;
        const params = (detail.default_config && detail.default_config.params) || {};
        const formFields = (detail.default_config && detail.default_config.form_fields) || [];
        const lineFields = (Array.isArray(formFields) ? formFields : []).filter(f => f && f.type === 'line_draw' && f.key);
        this.skillDeclaredLineFields = lineFields.map(f => ({
          key: f.key,
          label: f.label || f.key,
          hint: f.hint || '',
          required: !!f.required,
          sideKey: f.key === 'bypass_line' ? 'bypass_point' : 'enter_point'
        }));
        // 任意视觉技能都可画点线：技能未声明时用内置默认字段（非必填）
        this.lineDrawFields = this.skillDeclaredLineFields.length
          ? this.skillDeclaredLineFields.map(f => Object.assign({}, f))
          : DEFAULT_LINE_DRAW_FIELDS.map(f => Object.assign({}, f));
        // 画布上绘制的输入（电子围栏 ROI / Array<ROI> / 绊线 Tripwire）由"区域绘制"提供，
        // 不应出现在"技能参数"填写表里。
        const drawnKeys = this.collectDrawnParamKeys(detail);
        const startParams = this.startNodeInputParams(detail) || [];
        const metaByName = {};
        startParams.forEach(p => {
          if (p && p.name) metaByName[p.name] = p;
        });
        const hiddenKeys = new Set([
          'enable_default_sort_tracking',
          'tracking_algorithm',
          'enable_timing_log',
          'reference_images'
        ]);
        const fields = [];
        if (Array.isArray(formFields) && formFields.length) {
          formFields.forEach(f => {
            if (!f || !f.key || drawnKeys.has(f.key) || f.type === 'line_draw') return;
            const val = params[f.key] !== undefined ? params[f.key] : f.default;
            fields.push({
              key: f.key,
              default: val,
              type: f.type || this.getSkillParamType(val),
              label: f.label || (metaByName[f.key] && metaByName[f.key].display_name) || f.key,
              hint: f.hint || '',
              required: !!f.required,
              options: Array.isArray(f.options) ? f.options : []
            });
            if (!keepValues || this.form.skill_params[f.key] === undefined) {
              this.$set(this.form.skill_params, f.key, val === undefined ? '' : JSON.parse(JSON.stringify(val)));
            }
          });
        } else {
          Object.keys(params).forEach(key => {
            if (drawnKeys.has(key) || hiddenKeys.has(key)) return;
            const val = params[key];
            const meta = metaByName[key] || {};
            fields.push({
              key,
              default: val,
              type: key === 'reference_image_url' ? 'image' : this.getSkillParamType(val),
              label: key === 'reference_image_url' ? '校准模板图' : (meta.display_name || key),
              hint: key === 'reference_image_url' ? '可上传图片，或从已选点位截一张当前画面作为模板' : ''
            });
            if (!keepValues || this.form.skill_params[key] === undefined) {
              this.$set(this.form.skill_params, key, JSON.parse(JSON.stringify(val)));
            }
          });
        }
        Object.keys(params).forEach(key => {
          if (!keepValues || this.form.skill_params[key] === undefined) {
            this.$set(this.form.skill_params, key, JSON.parse(JSON.stringify(params[key])));
          }
        });
        this.skillDefaultParamKeys = Object.keys(params);
        this.skillParamFields = fields;
        this.syncRefPreviews();
        this.skillParamsReady = true;
        this.pruneSkillParamsToCurrentFields();
        this.applySkillDefaultModels(detail, !!keepValues);
        const roiInfo = this.computeRoiInfo(detail);
        this.skillNeedsFence = roiInfo.needsFence;
        this.fenceMultipleRoi = roiInfo.multiple;
        this.fenceRequired = this.computeFenceRequired(detail);
        this.fenceBindableNodes = this.extractRoiBindableNodes(detail);
        this.fenceDefaultRatio = null;
        this.fenceNodeDefaultRatios = this.extractFenceNodeDefaultRatios(detail);
        if (!this.fenceBindableNodes.length) {
          const opt = (this.skillOptions || []).find(o => o.ref === this.form.skill_ref);
          if (opt && opt.kind === 'graph' && opt.name) {
            try {
              const gres = await skillAPI.getGraph(opt.name);
              const gp = gres.data || {};
              const gdetail = gp.data !== undefined ? gp.data : gp;
              this.fenceBindableNodes = this.extractRoiBindableNodes(gdetail);
              if (!Object.keys(this.fenceNodeDefaultRatios || {}).length) {
                this.fenceNodeDefaultRatios = this.extractFenceNodeDefaultRatios(gdetail);
              }
            } catch (ge) { /* ignore */ }
          }
        }
        this.skillNeedsTripwire = this.computeSkillNeedsTripwire(detail);
      } catch (e) {
        console.warn('加载技能参数失败', e);
        this.skillParamFields = [];
        this.skillParamsReady = false;
        this.resetModelSelection();
        this.skillNeedsFence = true;
        this.skillNeedsTripwire = false;
        this.lineDrawFields = DEFAULT_LINE_DRAW_FIELDS.map(f => Object.assign({}, f));
        this.skillDeclaredLineFields = [];
        this.fenceRequired = false;
        this.fenceMultipleRoi = true;
        this.fenceBindableNodes = [];
        this.fenceDefaultRatio = null;
        this.fenceNodeDefaultRatios = {};
      } finally {
        this.skillParamsLoading = false;
      }
    },
    pruneSkillParamsToCurrentFields() {
      const keep = {};
      const allowed = new Set(this.skillDefaultParamKeys || []);
      (this.skillParamFields || []).forEach(p => { if (p && p.key) allowed.add(p.key); });
      allowed.add('reference_images');
      allowed.add('reference_image_url');
      Object.keys(this.form.skill_params || {}).forEach(key => {
        if (allowed.has(key)) keep[key] = this.form.skill_params[key];
      });
      this.form.skill_params = keep;
    },
    pickCurrentSkillParams() {
      if (!this.skillParamsReady) {
        return Object.assign({}, this.form.skill_params || {});
      }
      const src = this.form.skill_params || {};
      const out = {};
      const allowed = new Set(this.skillDefaultParamKeys || []);
      (this.skillParamFields || []).forEach(p => { if (p && p.key) allowed.add(p.key); });
      allowed.add('reference_images');
      allowed.add('reference_image_url');
      allowed.add('tracking_algorithm');
      allowed.forEach(key => {
        if (Object.prototype.hasOwnProperty.call(src, key)) out[key] = src[key];
      });
      // 跟踪算法：仅当用户显式选择且不同于技能默认时写入覆盖
      if (this.skillSupportsTracking) {
        const selected = String(this.form.tracking_algorithm || '').trim().toLowerCase();
        if (selected && selected !== String(this.skillDefaultTrackingAlgorithm || '').toLowerCase()) {
          out.tracking_algorithm = selected;
        } else {
          delete out.tracking_algorithm;
        }
      } else {
        delete out.tracking_algorithm;
      }
      return out;
    },
    ensureRefImagesMap() {
      if (!this.form.skill_params.reference_images || typeof this.form.skill_params.reference_images !== 'object') {
        this.$set(this.form.skill_params, 'reference_images', {});
      }
      return this.form.skill_params.reference_images;
    },
    cameraRefObject(cameraId) {
      const map = (this.form.skill_params && this.form.skill_params.reference_images) || {};
      return (map && map[cameraId]) || (this.form.cameras.length === 1 ? this.form.skill_params.reference_image_url : '') || '';
    },
    setCameraRefObject(cameraId, objectKey) {
      const map = this.ensureRefImagesMap();
      this.$set(map, cameraId, objectKey);
      const first = this.form.cameras[0];
      if (first && String(first.camera_id) === String(cameraId)) {
        this.$set(this.form.skill_params, 'reference_image_url', objectKey);
      } else if (!this.form.skill_params.reference_image_url) {
        this.$set(this.form.skill_params, 'reference_image_url', objectKey);
      }
    },
    unwrapRefPayload(res) {
      const payload = (res && res.data) || {};
      return payload.data !== undefined ? payload.data : payload;
    },
    async refreshRefPreview(cameraId, objectKey) {
      if (!objectKey) return;
      try {
        const res = await runPlanAPI.getReferenceImageBlob(objectKey);
        const blob = res && res.data;
        if (!blob) return;
        const old = this.refPreviewBlobs[cameraId];
        if (old) URL.revokeObjectURL(old);
        this.$set(this.refPreviewBlobs, cameraId, URL.createObjectURL(blob));
      } catch (e) {
        console.warn('加载校准模板预览失败', e);
      }
    },
    syncRefPreviews() {
      (this.form.cameras || []).forEach(c => {
        const key = this.cameraRefObject(c.camera_id);
        if (key) this.refreshRefPreview(c.camera_id, key);
      });
    },
    revokeRefPreviews() {
      Object.keys(this.refPreviewBlobs || {}).forEach(id => {
        const url = this.refPreviewBlobs[id];
        if (url) URL.revokeObjectURL(url);
      });
      this.refPreviewBlobs = {};
    },
    async captureRefFromCamera(cam) {
      if (!cam || !cam.camera_id) return;
      this.$set(this.capturingRef, cam.camera_id, true);
      try {
        const res = await runPlanAPI.captureReferenceImage(cam.camera_id);
        const data = this.unwrapRefPayload(res);
        const objectKey = (data && (data.url || data.object)) || '';
        if (!objectKey) throw new Error('截图未返回模板图');
        this.setCameraRefObject(cam.camera_id, objectKey);
        await this.refreshRefPreview(cam.camera_id, objectKey);
        this.$message.success('已从点位截取校准模板');
      } catch (e) {
        this.$message.error(formatApiError(e, '从点位截图失败'));
      } finally {
        this.$set(this.capturingRef, cam.camera_id, false);
      }
    },
    async uploadRefForCamera(cam, opt) {
      const file = opt && opt.file;
      if (!cam || !file) return;
      this.$set(this.uploadingRef, cam.camera_id, true);
      try {
        const res = await runPlanAPI.uploadReferenceImage(file);
        const data = this.unwrapRefPayload(res);
        const objectKey = (data && (data.url || data.object)) || '';
        if (!objectKey) throw new Error('上传未返回模板图');
        this.setCameraRefObject(cam.camera_id, objectKey);
        await this.refreshRefPreview(cam.camera_id, objectKey);
        this.$message.success('校准模板已上传');
        if (opt.onSuccess) opt.onSuccess();
      } catch (e) {
        this.$message.error(formatApiError(e, '上传模板图失败'));
        if (opt.onError) opt.onError(e);
      } finally {
        this.$set(this.uploadingRef, cam.camera_id, false);
      }
    },
    async autoCaptureMissingRefs() {
      if (this.isView || !this.hasImageSkillParam) return;
      const missing = (this.form.cameras || []).filter(c => !this.cameraRefObject(c.camera_id));
      if (!missing.length) return;
      for (let i = 0; i < missing.length; i++) {
        await this.captureRefFromCamera(missing[i]);
      }
    },
    validateImageParams() {
      if (!this.hasImageSkillParam) return true;
      const miss = (this.form.cameras || []).filter(c => !this.cameraRefObject(c.camera_id));
      if (!miss.length) return true;
      const names = miss.map(c => c.camera_name).join('、');
      this.$message.warning('请为点位设置校准模板图：' + names);
      return false;
    },
    // 技能输入声明了什么就绘制什么：开始节点声明 ROI → 多边形围栏；声明 Tripwire → 绊线。
    // 非技能图（传统视觉技能）无法判断，保持显示围栏配置（仅多边形）。
    startNodeInputParams(detail) {
      const dc = (detail && detail.default_config) || {};
      const gj = dc.graph_json || dc.graphJson;
      if (!gj || !Array.isArray(gj.nodes)) return null;
      const startNode = gj.nodes.find(n => {
        const t = n.type || (n.properties && n.properties.nodeType);
        return t === 'start';
      });
      if (!startNode) return null;
      const cfg = startNode.config || (startNode.properties && startNode.properties.config) || {};
      return cfg.input_params || [];
    },
    startNodeInputTypes(detail) {
      const params = this.startNodeInputParams(detail);
      if (params === null) return null;
      return params.map(p => String((p && p.type) || '').toLowerCase());
    },
    // 收集"在画布上绘制"的入参名（电子围栏 ROI / Array<ROI> / 绊线 Tripwire），
    // 这些由"区域绘制"提供，需从"技能参数"填写表里剔除。
    collectDrawnParamKeys(detail) {
      const keys = new Set();
      const params = this.startNodeInputParams(detail);
      if (!params) return keys;
      params.forEach(p => {
        if (!p || !p.name) return;
        const type = String(p.type || '').toLowerCase();
        const itemType = String(p.item_type || '').toLowerCase();
        const isRoi = type === 'roi' || (type === 'array' && itemType === 'roi');
        const isTripwire = type === 'tripwire' || (type === 'array' && itemType === 'tripwire');
        if (isRoi || isTripwire) keys.add(String(p.name));
      });
      return keys;
    },
    // 计算技能对电子围栏的需求：是否需要绘制、是否允许多个。
    // - 单个 ROI（type=ROI）：需要围栏，固定 1 块
    // - Array<ROI>（type=Array, item_type=ROI）：需要围栏，允许多块
    // - 接到围栏的节点数不再放开数量（要多块请把开始节点改成 Array<ROI>）
    // - 非技能图（无法判断）：保持显示围栏且不限制数量
    computeRoiInfo(detail) {
      try {
        const params = this.startNodeInputParams(detail);
        if (params === null) return { needsFence: true, multiple: true };
        let needsFence = false;
        let multiple = false;
        params.forEach(p => {
          const type = String((p && p.type) || '').toLowerCase();
          const itemType = String((p && p.item_type) || '').toLowerCase();
          if (type === 'roi') {
            needsFence = true;
          } else if (type === 'array' && itemType === 'roi') {
            needsFence = true;
            multiple = true;
          }
        });
        return { needsFence, multiple };
      } catch (e) {
        return { needsFence: true, multiple: true };
      }
    },
    computeFenceRequired(detail) {
      try {
        const params = this.startNodeInputParams(detail);
        if (params === null) return false;
        return params.some(p => {
          if (!p || !p.required) return false;
          const type = String(p.type || '').toLowerCase();
          const itemType = String(p.item_type || '').toLowerCase();
          return type === 'roi' || type === 'tripwire'
            || (type === 'array' && (itemType === 'roi' || itemType === 'tripwire'));
        });
      } catch (e) {
        return false;
      }
    },
    graphJsonOf(detail) {
      const dc = (detail && detail.default_config) || {};
      return dc.graph_json || dc.graphJson || (detail && detail.graph_json) || null;
    },
    clampFenceRatio(v) {
      const n = Number(v);
      if (Number.isNaN(n)) return null;
      return Math.max(0, Math.min(1, n));
    },
    extractFenceNodeDefaultRatios(detail) {
      const out = {};
      const gj = this.graphJsonOf(detail);
      (gj && gj.nodes || []).forEach(n => {
        if (!n || n.type === 'start' || !n.id) return;
        const cfg = n.config || {};
        if (cfg.fence_default_ratio == null || cfg.fence_default_ratio === '') return;
        const v = this.clampFenceRatio(cfg.fence_default_ratio);
        if (v != null) out[n.id] = v;
      });
      return out;
    },
    extractRoiBindableNodes(detail) {
      const TYPE_ZH = {
        motion_state: '运动状态',
        region_filter: '区域过滤',
        detection_model: '视觉模型',
        pose_keypoints: '姿态关键点',
        vlm_model: '多模态大模型'
      };
      const gj = this.graphJsonOf(detail);
      if (!gj || !Array.isArray(gj.nodes)) return [];
      const ids = {};
      (gj.nodes || []).forEach(n => {
        const refs = (n && n.config && n.config._input_refs) || {};
        if (refs.roi) ids[n.id] = true;
      });
      (gj.edges || []).forEach(e => {
        const tp = (e && (e.target_port || e.targetPort)) || '';
        if (tp === 'roi') ids[e.target || e.targetNodeId] = true;
      });
      return (gj.nodes || []).filter(n => n && ids[n.id]).map(n => ({
        id: n.id,
        type: n.type,
        name: n.name || (n.config && n.config.name_zh) || TYPE_ZH[n.type] || n.id
      }));
    },
    computeSkillNeedsTripwire(detail) {
      try {
        const types = this.startNodeInputTypes(detail);
        if (types === null) return false;
        return types.includes('tripwire');
      } catch (e) {
        return false;
      }
    },
    fenceDrawn(cam) {
      if (!cam || !cam.fence) return false;
      const hasRegions = cam.fence.regions && cam.fence.regions.length > 0;
      const hasTripwires = cam.fence.tripwires && cam.fence.tripwires.length > 0;
      return hasRegions || hasTripwires;
    },
    lineDrawn(cam) {
      if (!cam || !cam.fence) return false;
      return (this.lineDrawFields || []).some(f => {
        const cfg = cam.fence[f.key];
        return cfg && Array.isArray(cfg.lines) && cfg.lines.length > 0;
      });
    },
    anyDrawn(cam) {
      return this.fenceDrawn(cam) || this.lineDrawn(cam);
    },
    drawBadgeClass(cam) {
      if (this.anyDrawn(cam)) return 'drawn';
      if (this.fenceRequired && !this.fenceDrawn(cam)) return 'skip';
      if (this.requiredLineFields.length && !this.lineDrawn(cam)) return 'skip';
      return '';
    },
    drawBadgeText(cam) {
      if (this.anyDrawn(cam)) return '已绘制';
      if (this.fenceRequired && !this.fenceDrawn(cam)) return '未绘制·不启动';
      if (this.requiredLineFields.length && !this.lineDrawn(cam)) return '未绘制·必填';
      return '未绘制';
    },
    snapshotUrl(cameraId) {
      return runPlanAPI.getCameraSnapshotUrl(cameraId);
    },
    openFence(cam) {
      this.currentFenceCam = cam;
      this.fenceEditing = cam.fence ? JSON.parse(JSON.stringify(cam.fence)) : null;
      this.fenceVisible = true;
    },
    validateCountLines() {
      const required = this.requiredLineFields;
      if (!required.length) return true;
      const missing = this.form.cameras.filter(c => required.some(f => {
        const cfg = c.fence && c.fence[f.key];
        return !(cfg && Array.isArray(cfg.lines) && cfg.lines.length);
      }));
      if (!missing.length) return true;
      this.$message.warning('请为点位绘制过线计数线：' + missing.map(c => c.camera_name).join('、'));
      return false;
    },
    onFenceConfirm(fence) {
      if (this.currentFenceCam) {
        this.$set(this.currentFenceCam, 'fence', fence);
      }
    },
    async nextStep() {
      if (this.step === 0) {
        if (!this.form.skill_ref) { this.$message.warning('请选择 AI 技能'); return; }
        if (!this.form.cameras.length) { this.$message.warning('请至少选择一个点位'); return; }
        if (!this.form.run_cycle.weekdays.length) { this.$message.warning('请选择运行频率'); return; }
        const half = (this.form.run_cycle.periods || []).find(p => Boolean(p.start) !== Boolean(p.end));
        if (half) { this.$message.warning('运行时段请同时填写开始和结束时间，或全部留空表示全天'); return; }
        this.step += 1;
        await this.autoCaptureMissingRefs();
        return;
      }
      if (this.step === 1) {
        if (!this.validateImageParams()) return;
        if (!this.validateCountLines()) return;
        this.ensureAlertNameDefault();
      }
      if (this.step < 2) this.step += 1;
    },
    prevStep() {
      if (this.step > 0) this.step -= 1;
    },
    buildPayload() {
      const cameras = this.form.cameras.map(c => ({
        camera_id: c.camera_id,
        camera_name: c.camera_name,
        fence: this.toBackendFence(c.fence)
      }));
      // 智能复判配置随「预警规则」保存在 alert_config 中，创建时由后端下发到派生子任务
      const reviewEnabled = !!this.form.review_enabled;
      const alertConfig = Object.assign({}, this.form.alert_config, {
        review_enabled: reviewEnabled,
        review_skill_class_id: reviewEnabled ? (this.form.review_skill_class_id || null) : null
      });
      const payload = {
        analysis_resource: this.form.analysis_resource,
        skill_kind: this.form.skill_kind,
        skill_name: this.form.skill_name,
        enabled: this.form.enabled,
        run_cycle: {
          type: this.form.run_cycle.type,
          weekdays: this.form.run_cycle.weekdays,
          periods: (this.form.run_cycle.periods || []).filter(p => p.start && p.end).map(p => ({
            start: p.start,
            end: p.end
          }))
        },
        frame_extraction: this.form.frame_extraction,
        skill_params: (() => {
          if (this.form.skill_kind !== 'llm') this.applySelectedModelVersion();
          return this.pickCurrentSkillParams();
        })(),
        required_models: this.form.skill_kind === 'llm' ? [] : this.normalizeRequiredModelsForSave(),
        alert_name: this.form.alert_name,
        alert_level: this.form.alert_level === '' ? 0 : this.form.alert_level,
        alert_config: alertConfig,
        cameras
      };
      if (this.form.skill_kind === 'llm') {
        payload.llm_skill_id = this.form.llm_skill_id;
      } else {
        payload.skill_class_id = this.form.skill_class_id;
      }
      return payload;
    },
    toBackendFence(fence) {
      const regions = (fence && fence.regions) || [];
      const tripwires = (fence && fence.tripwires) || [];
      const lineEntries = [];
      if (fence && typeof fence === 'object') {
        Object.keys(fence).forEach(key => {
          const cfg = fence[key];
          if (cfg && Array.isArray(cfg.lines) && cfg.lines.length) {
            lineEntries.push([key, cfg]);
          }
        });
      }
      if (!regions.length && !tripwires.length && !lineEntries.length) {
        return { enabled: false, points: [] };
      }
      const out = {
        enabled: true,
        regions,
        points: regions.length ? (regions[0].points || []) : [],
        show_outside_fence: this.form.show_outside_fence !== false
      };
      if (tripwires.length) out.tripwires = tripwires;
      lineEntries.forEach(([key, cfg]) => { out[key] = cfg; });
      return out;
    },
    formatSaveError(e) {
      return formatApiError(e, '请检查配置');
    },
    resetSaveProgress() {
      this.saveBackgrounded = false;
      this.saveProgress = {
        job_id: '',
        status: 'pending',
        phase: 'pending',
        message: '正在提交...',
        current: 0,
        total: this.form.cameras ? this.form.cameras.length : 0,
        percent: 0,
        error: null,
        op: this.isEdit ? 'update' : 'create',
        plan_id: this.isEdit && this.editPlan ? this.editPlan.plan_id : null
      };
    },
    applySaveJob(job) {
      if (!job) return;
      this.saveProgress = {
        job_id: job.job_id || this.saveProgress.job_id,
        status: job.status || '',
        phase: job.phase || '',
        message: job.message || '',
        current: job.current || 0,
        total: job.total || 0,
        percent: Math.max(0, Math.min(100, Number(job.percent) || 0)),
        error: job.error || null,
        op: job.op || this.saveProgress.op || (this.isEdit ? 'update' : 'create'),
        plan_id: job.plan_id || this.saveProgress.plan_id || null
      };
      if (this.saveProgress.job_id && (this.saveProgress.status === 'pending' || this.saveProgress.status === 'running')) {
        saveActiveSaveJob(this.saveProgress);
      }
    },
    stopSaveProgressPoll() {
      if (this.saveProgressTimer) {
        clearTimeout(this.saveProgressTimer);
        this.saveProgressTimer = null;
      }
    },
    waitForSaveJob(jobId) {
      return new Promise((resolve, reject) => {
        this.saveWaitResolve = resolve;
        this.saveWaitReject = reject;
        const startedAt = Date.now();
        const maxMs = 15 * 60 * 1000;
        let consecutiveErrors = 0;
        const tick = async () => {
          if (this.saveBackgrounded) return;
          if (Date.now() - startedAt > maxMs) {
            reject(new Error('保存时间过长，请关闭后在列表页查看进度'));
            return;
          }
          try {
            const res = await runPlanAPI.getSaveJob(jobId);
            consecutiveErrors = 0;
            const payload = (res && res.data) || {};
            const job = payload.data || payload;
            this.applySaveJob(job);
            if (job.status === 'done') {
              resolve(job);
              return;
            }
            if (job.status === 'failed') {
              reject(new Error(job.error || job.message || '保存失败'));
              return;
            }
            this.saveProgressTimer = setTimeout(tick, 500);
          } catch (e) {
            if (this.saveBackgrounded) return;
            consecutiveErrors += 1;
            const status = e && e.response && e.response.status;
            // 瞬时超时/网络抖动：继续轮询，不要把正在跑的保存判失败
            if (status === 404 && consecutiveErrors >= 8) {
              reject(new Error('保存进度已失效，请刷新列表确认是否已保存成功'));
              return;
            }
            if (consecutiveErrors >= 25) {
              reject(e);
              return;
            }
            this.saveProgressTimer = setTimeout(tick, status === 404 ? 400 : 1200);
          }
        };
        tick();
      });
    },
    backgroundSave() {
      if (this.saveBackgrounded) return;
      if (!this.saveProgress.job_id) {
        this.saveProgressVisible = false;
        this.innerVisible = false;
        return;
      }
      this.saveBackgrounded = true;
      this.stopSaveProgressPoll();
      const snapshot = Object.assign({}, this.saveProgress);
      saveActiveSaveJob(snapshot);
      if (this.saveWaitResolve) {
        this.saveWaitResolve({ backgrounded: true, ...snapshot });
        this.saveWaitResolve = null;
        this.saveWaitReject = null;
      }
      this.$emit('background-save', snapshot);
      this.saveProgressVisible = false;
      this.innerVisible = false;
      this.submitting = false;
      this.$message.success('已转为后台保存，可随时在列表页查看进度');
    },
    onFooterClose() {
      if (this.saveJobRunning && this.saveProgress.job_id) {
        this.backgroundSave();
        return;
      }
      this.innerVisible = false;
    },
    onSaveProgressDialogClose() {
      // 点 X / ESC：进行中则后台继续，失败则仅关闭
      if (this.saveBackgrounded) return;
      if (this.saveProgress.job_id && ['pending', 'running'].includes(this.saveProgress.status)) {
        this.backgroundSave();
      }
    },
    async submit() {
      this.ensureAlertNameDefault();
      if (!this.form.alert_name) { this.$message.warning('请输入预警名称'); this.step = 2; return; }
      if (this.form.alert_level === '') { this.$message.warning('请选择预警等级'); this.step = 2; return; }
      if (this.form.review_enabled && !this.form.review_skill_class_id) {
        this.$message.warning('已启用智能复判，请选择复判技能'); this.step = 2; return;
      }
      if (this.form.review_enabled) {
        // 提交前再确认一次大模型可用性；不可用时 checkReviewLlmHealth 会自动关闭并提示
        const available = await this.checkReviewLlmHealth(false);
        if (!available) { this.step = 2; return; }
      }
      this.submitting = true;
      this.resetSaveProgress();
      this.saveProgressVisible = true;
      try {
        const payload = this.buildPayload();
        const startRes = this.isEdit
          ? await runPlanAPI.updatePlan(this.editPlan.plan_id, payload)
          : await runPlanAPI.createPlan(payload);
        const startPayload = (startRes && startRes.data) || {};
        const job = startPayload.data || startPayload;
        const jobId = job && job.job_id;
        if (!jobId) {
          throw new Error('未返回保存任务 ID');
        }
        this.applySaveJob(Object.assign({}, job, {
          op: this.isEdit ? 'update' : 'create',
          plan_id: this.isEdit && this.editPlan ? this.editPlan.plan_id : (job.plan_id || null)
        }));
        const finished = await this.waitForSaveJob(jobId);
        if (finished && finished.backgrounded) {
          return;
        }
        this.$message.success(this.isEdit ? '更新成功' : '创建成功');
        this.$emit('saved');
        this.saveProgressVisible = false;
        this.innerVisible = false;
      } catch (e) {
        if (this.saveBackgrounded) return;
        const msg = e && e.message && !e.response ? e.message : this.formatSaveError(e);
        this.saveProgress.status = 'failed';
        this.saveProgress.error = msg;
        this.saveProgress.message = '保存失败';
        this.$message.error('保存失败：' + msg);
      } finally {
        if (!this.saveBackgrounded) {
          this.stopSaveProgressPoll();
          this.submitting = false;
        }
      }
    },
    onClosed() {
      // 抽屉关闭时若保存仍在进行，交给列表页继续跟踪
      if (!this.saveBackgrounded && this.saveProgress.job_id
          && ['pending', 'running'].includes(this.saveProgress.status)) {
        this.backgroundSave();
      }
      this.stopSaveProgressPoll();
      this.step = 0;
      this.form = defaultForm();
      this.resultStreams = [];
      this.skillParamFields = [];
      this.skillDefaultParamKeys = [];
      this.skillParamsReady = false;
      this.skillParamsLoading = false;
      this.skillDefaultModelName = '';
      this.skillDefaultModels = [];
      this.modelOptions = [];
      this.modelOptionsLoading = false;
      this.revokeRefPreviews();
      this.capturingRef = {};
      this.uploadingRef = {};
      this.alertNameTouched = false;
      this.mergeAdvancedOpen = false;
      this.pointStatusMap = {};
      this.reviewHealthChecking = false;
      this.reviewLlmHealth = { checked: false, available: true, detail: '' };
      this.saveProgressVisible = false;
      this.resetSaveProgress();
    }
  }
};
</script>

<style scoped>
.drawer-title { display: flex; align-items: center; justify-content: flex-start; gap: 10px; text-align: left; }
.drawer-title__text { font-size: 16px; font-weight: 600; color: #1d2129; }

.drawer-body { padding: 0 24px 88px; height: calc(100vh - 110px); overflow-y: auto; text-align: left; }

.step-pane { text-align: left; }

/* 步骤条 */
.step-bar {
  display: flex; align-items: center; justify-content: center;
  gap: 0; margin: 8px 0 28px; padding: 0 20px;
}
.step-item {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px 0; position: relative; cursor: pointer;
  color: #909399; font-size: 13px;
}
.step-item:not(:last-child)::after {
  content: ''; position: absolute; right: 0; top: 50%;
  width: calc(50% - 20px); height: 2px; background: #e4e7ed;
  transform: translate(50%, -50%); z-index: 0;
}
.step-item.done:not(:last-child)::after { background: #409eff; }
.step-num {
  width: 26px; height: 26px; border-radius: 50%;
  border: 2px solid #dcdfe6; display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: 600; background: #fff; z-index: 1; transition: all 0.2s;
}
.step-item.active .step-num { border-color: #409eff; background: #409eff; color: #fff; }
.step-item.done .step-num { border-color: #409eff; background: #409eff; color: #fff; }
.step-item.active { color: #303133; font-weight: 600; }
.step-item.done { color: #409eff; }

/* 表单区块 */
.form-section {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px 20px 8px;
  margin-bottom: 16px;
  text-align: left;
}
.section-head {
  font-size: 14px; font-weight: 600; color: #1d2129;
  margin-bottom: 16px; padding-bottom: 10px;
  border-bottom: 1px solid #f0f2f5;
  text-align: left;
}
.section-head i { margin-right: 6px; color: #409eff; }
.section-head--with-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.section-osd {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 400;
}
.section-osd__label {
  font-size: 13px;
  color: #4e5969;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.section-osd__help {
  margin-right: 0 !important;
  color: #a8abb2 !important;
  cursor: help;
  font-size: 14px;
}
.section-osd__help:hover { color: #409eff !important; }

.form-section >>> .el-form-item__label {
  text-align: left;
}
.form-section >>> .el-form-item__content {
  text-align: left;
}
.form-section >>> .el-radio-group {
  text-align: left;
}

.hint { font-size: 12px; color: #a8abb2; line-height: 1.6; margin-top: 4px; }

.rtsp-streaming-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.rtsp-streaming-row__label {
  font-size: 13px;
  color: #606266;
}
.rtsp-streaming-row__status {
  font-size: 12px;
  color: #909399;
}
.rtsp-streaming-row__status.is-on {
  color: #67C23A;
}
.rtsp-stream-urls {
  margin-top: 8px;
  padding: 8px 10px;
  background: #f5f7fa;
  border-radius: 4px;
}
.rtsp-stream-url + .rtsp-stream-url {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #e4e7ed;
}
.rtsp-stream-url__name {
  font-size: 12px;
  color: #303133;
  margin-bottom: 4px;
}
.rtsp-stream-url__line {
  display: flex;
  align-items: center;
  gap: 8px;
  line-height: 22px;
}
.rtsp-stream-url__proto {
  flex: 0 0 42px;
  font-size: 12px;
  color: #909399;
}
.rtsp-stream-url__value {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: #606266;
  word-break: break-all;
}
.rtsp-stream-url__copy {
  flex: 0 0 auto;
  font-size: 12px;
  color: #409eff;
  cursor: pointer;
}
.rtsp-streaming-row__help {
  color: #909399;
  cursor: help;
}
.rtsp-streaming-alert {
  margin-top: 10px;
  max-width: 520px;
}

.skill-params-hint {
  font-size: 13px;
  color: #909399;
  padding: 4px 0 8px;
}
.skill-params-form >>> .skill-param-row.el-form-item {
  margin-bottom: 14px;
}
.skill-params-form >>> .skill-param-row .el-form-item__label {
  line-height: 1.4;
  word-break: break-all;
  padding-top: 7px;
}
.skill-params-form >>> .skill-param-row .el-form-item__content {
  line-height: 32px;
}
.skill-param-number,
.skill-param-input {
  width: 200px;
}
.skill-params-form >>> .el-input-number .el-input__inner {
  padding-right: 42px;
  text-align: left;
}
.ref-image-panel {
  width: 100%;
  max-width: 520px;
}
.ref-image-hint {
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
  margin-bottom: 8px;
}
.ref-image-empty {
  font-size: 12px;
  color: #c0c4cc;
}
.ref-image-row {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 8px;
  background: #fafbfc;
}
.ref-image-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.ref-image-cam {
  font-size: 13px;
  color: #303133;
  font-weight: 600;
}
.ref-image-state {
  font-size: 12px;
}
.ref-image-state.is-ok { color: #67c23a; }
.ref-image-state.is-miss { color: #e6a23c; }
.ref-image-preview {
  width: 100%;
  height: 120px;
  border-radius: 6px;
  background: #0f1724;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
}
.ref-image-preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.ref-image-ph {
  color: #5b6474;
  font-size: 22px;
}
.ref-image-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.param-readonly-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.param-readonly-json {
  margin: 0;
  padding: 6px 8px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
  max-width: 360px;
  overflow-x: auto;
  word-break: break-all;
  white-space: pre-wrap;
}

.skill-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.skill-option__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.review-health { margin-left: 12px; font-size: 12px; }
.review-health i { margin-right: 2px; }
.review-health--checking { color: #909399; }
.review-health--error { color: #f56c6c; }
.review-health--ok { color: #67c23a; }
.review-health__detail { color: #f56c6c; }

.req { color: #f56c6c; margin-left: 2px; }

.cycle-box { background: #fafbfc; border-radius: 8px; padding: 16px; margin-top: 8px; border: 1px solid #f0f2f5; }
.cycle-row { display: flex; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 6px; }
.cycle-label { width: 80px; font-size: 13px; color: #606266; flex-shrink: 0; }
.weekday-group { display: flex; flex-wrap: wrap; gap: 6px; }
.weekday {
  width: 32px; height: 32px; border-radius: 50%;
  border: 1px solid #dcdfe6; font-size: 12px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; color: #606266; transition: all 0.15s;
}
.weekday.active { color: #fff; background: #409eff; border-color: #409eff; }
.weekday.disabled { cursor: default; }
.dash { margin: 0 6px; color: #909399; font-size: 13px; }
.del-period { margin-left: 8px; color: #f56c6c; cursor: pointer; font-size: 16px; }
.add-period { color: #409eff; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; }

.point-tip {
  background: #ecf5ff; color: #409eff; font-size: 12px;
  padding: 8px 12px; border-radius: 6px; margin-bottom: 12px;
  display: flex; align-items: center; gap: 6px;
}
.model-select-item { margin-bottom: 18px; }
.model-select-item >>> .el-form-item__content { line-height: normal; }
.model-tip {
  background: #ecf5ff; color: #409eff; font-size: 12px;
  padding: 8px 12px; border-radius: 6px; margin-bottom: 8px;
  display: flex; align-items: flex-start; gap: 6px; line-height: 1.5;
  max-width: 100%;
}
.model-default-hint { margin: 0 0 8px; max-width: 100%; }
.model-count-hint { color: #e6a23c; margin-left: 4px; }
.model-selector {
  display: flex; border: 1px solid #ebeef5; border-radius: 8px;
  height: 280px; overflow: hidden; width: 100%; max-width: 640px;
}
.ms-available {
  flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column;
  border-right: 1px solid #ebeef5; padding: 10px; background: #fafbfc; gap: 8px;
}
.ms-selected {
  width: 260px; flex-shrink: 0; padding: 12px;
  display: flex; flex-direction: column; background: #fff;
}
.ms-available .ps-list, .ms-selected .ps-list { margin-top: 0; }
.ps-item.org-item.disabled {
  opacity: 0.55; cursor: not-allowed;
}
.model-selected-item { align-items: flex-start; gap: 4px; }
.model-order-badge {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 18px; height: 18px; padding: 0 4px; margin-right: 4px;
  border-radius: 9px; background: #409eff; color: #fff;
  font-size: 11px; font-weight: 600; vertical-align: middle;
}
.model-item-actions {
  display: flex; align-items: center; gap: 2px; flex-shrink: 0; margin-top: 2px;
}
.model-item-actions i {
  cursor: pointer; color: #c0c4cc; padding: 3px; font-size: 13px;
}
.model-item-actions i:hover { color: #409eff; }
.model-item-actions .el-icon-close:hover { color: #f56c6c; }
.model-item-actions i.disabled {
  opacity: 0.35; cursor: not-allowed; pointer-events: none;
}
.point-selector { display: flex; border: 1px solid #ebeef5; border-radius: 8px; height: 360px; overflow: hidden; }
.ps-tree {
  flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column;
  border-right: 1px solid #ebeef5; padding: 10px; background: #fafbfc;
}
.ps-tree >>> .channel-tree-panel {
  flex: 1;
  min-height: 0;
}
.ps-tree-tip { font-size: 11px; color: #909399; margin-top: 8px; text-align: left; }
.ps-selected {
  width: 240px; flex-shrink: 0; padding: 12px;
  display: flex; flex-direction: column; background: #fff;
}
.ps-col { flex: 1; border-right: 1px solid #ebeef5; padding: 12px; display: flex; flex-direction: column; background: #fafbfc; }
.ps-col:last-child { border-right: none; background: #fff; }
.ps-head { font-size: 13px; color: #303133; font-weight: 600; display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; text-align: left; }
.ps-list { flex: 1; overflow-y: auto; margin-top: 4px; }
.ps-item { padding: 7px 6px; font-size: 13px; color: #606266; display: flex; align-items: center; border-radius: 4px; }
.org-item { cursor: pointer; }
.org-item:hover { background: #ecf5ff; }
.org-item.active { background: #ecf5ff; }
.org-item i { color: #409eff; margin-right: 6px; }
.org-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.org-count { color: #909399; font-size: 12px; margin-left: 6px; }
.selected-item { justify-content: space-between; align-items: flex-start; }
.selected-item__main { flex: 1; min-width: 0; }
.selected-item__name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 2px;
}
.selected-item__name i { color: #409eff; margin-right: 4px; }
.selected-item__status {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #909399;
}
.selected-item .status-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.selected-item .status-dot.is-active { background: #67c23a; }
.selected-item .status-dot.is-idle { background: #e6a23c; }
.selected-item .status-dot.is-offline { background: #c0c4cc; }
.selected-item .el-icon-close { cursor: pointer; color: #c0c4cc; padding: 4px; flex-shrink: 0; margin-top: 2px; }
.selected-item .el-icon-close:hover { color: #f56c6c; }
.clear-link { color: #409eff; font-size: 12px; cursor: pointer; font-weight: 400; }
.empty-tip-sm { color: #c0c4cc; font-size: 12px; text-align: center; padding: 40px 10px; line-height: 1.8; }

.frame-box { background: #fafbfc; border-radius: 8px; padding: 12px 16px; display: flex; align-items: center; flex-wrap: wrap; gap: 4px; border: 1px solid #f0f2f5; }
.frame-box--inline { display: inline-flex; }
.frame-text { font-size: 13px; color: #606266; }

.region-draw { display: flex; border: 1px solid #ebeef5; border-radius: 8px; min-height: 320px; overflow: hidden; }
.region-list { width: 220px; border-right: 1px solid #ebeef5; padding: 10px; background: #fafbfc; overflow-y: auto; }
.region-cam {
  display: flex; align-items: center; gap: 6px;
  padding: 10px; font-size: 13px; color: #606266;
  cursor: pointer; border-radius: 6px; margin-bottom: 4px; transition: background 0.15s;
}
.region-cam:hover { background: #ecf5ff; }
.region-cam.active { background: #ecf5ff; color: #409eff; }
.region-cam__name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.region-cam__badge { font-size: 11px; color: #909399; background: #f0f2f5; padding: 1px 6px; border-radius: 8px; }
.region-cam__badge.drawn { color: #67c23a; background: #f0f9eb; }
.region-cam__badge.skip { color: #e6a23c; background: #fdf6ec; }
.region-required-hint {
  margin: 0 0 8px;
  font-size: 12px;
  line-height: 1.5;
  color: #e6a23c;
}
.region-canvas { flex: 1; padding: 14px; display: flex; flex-direction: column; }
.region-canvas--empty { align-items: center; justify-content: center; }
.region-toolbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
.region-status__label { font-size: 13px; font-weight: 600; color: #303133; }
.region-preview {
  position: relative; background: #1d2129; border-radius: 8px;
  flex: 1; min-height: 220px; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
}
.region-preview__ph { position: relative; z-index: 0; display: flex; flex-direction: column; align-items: center; color: #909399; font-size: 12px; }
.region-preview__ph i { font-size: 36px; margin-bottom: 8px; }

.alert-level-select { width: 240px; }

.merge-switch-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.merge-effect-link {
  color: #409eff;
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  text-decoration: none;
}
.merge-effect-link:hover { color: #66b1ff; }
.merge-effect-popover__body { text-align: left; }
.merge-effect-popover__title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
}
.merge-effect-img {
  display: block;
  width: 100%;
  height: auto;
}
.merge-cycle-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.merge-cycle-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.merge-gear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #909399;
  cursor: pointer;
  transition: all 0.15s;
  vertical-align: middle;
}
.merge-gear-btn:hover:not(:disabled),
.merge-gear-btn.is-active {
  color: #409eff;
  background: #ecf5ff;
}
.merge-gear-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.merge-gear-btn i { font-size: 14px; }
.merge-advanced-collapse {
  border: none;
  margin-top: 4px;
}
.merge-advanced-collapse >>> .el-collapse-item__header {
  height: 36px;
  line-height: 36px;
  font-size: 13px;
  color: #409eff;
  border: none;
  background: transparent;
  padding-left: 0;
}
.merge-advanced-collapse >>> .el-collapse-item__wrap {
  border: none;
}
.merge-advanced-collapse >>> .el-collapse-item__content {
  padding: 4px 0 0;
}
.video-behavior-box {
  margin-top: 0;
  margin-bottom: 8px;
  align-items: flex-start;
}
.video-behavior-box strong { color: #303133; font-weight: 600; }
.video-advanced-form { margin-top: 4px; }
.video-range-help {
  margin-left: 4px;
  color: #909399;
  cursor: help;
  font-size: 14px;
}
.info-box { background: #ecf5ff; color: #409eff; font-size: 12px; padding: 8px 12px; border-radius: 6px; margin-top: 8px; line-height: 1.6; display: flex; gap: 6px; max-width: 560px; }

.drawer-footer {
  position: absolute; bottom: 0; left: 0; right: 0;
  padding: 14px 24px; border-top: 1px solid #ebeef5;
  background: #fff; text-align: right; z-index: 10;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.04);
}
</style>

<style>
.run-plan-drawer .el-drawer__header {
  margin-bottom: 0;
  padding: 16px 24px;
  border-bottom: 1px solid #f0f2f5;
  text-align: left;
}
.run-plan-drawer .el-drawer__body { padding: 0; position: relative; text-align: left; }
.run-plan-drawer .el-drawer__close-btn { text-align: right; }
.merge-effect-popover { padding: 16px !important; }
.alert-level-select-dropdown { min-width: 240px !important; }
.alert-level-select-dropdown .el-select-dropdown__item {
  height: auto;
  line-height: normal;
  padding: 8px 16px;
}
.alert-level-select-dropdown .alert-level-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 12px;
}
.alert-level-select-dropdown .alert-level-option__left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #303133;
}
.alert-level-select-dropdown .level-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.alert-level-select-dropdown .level-dot--1 { background: #f56c6c; }
.alert-level-select-dropdown .level-dot--2 { background: #e6a23c; }
.alert-level-select-dropdown .level-dot--3 { background: #409eff; }
.alert-level-select-dropdown .level-dot--4 { background: #909399; }

.save-progress { padding: 8px 4px 4px; text-align: center; }
.save-progress__msg {
  margin: 16px 0 4px;
  font-size: 13px;
  color: #303133;
  line-height: 1.5;
}
.save-progress__count {
  margin: 0;
  font-size: 12px;
  color: #909399;
}
.save-progress__error {
  margin: 12px 0 0;
  font-size: 12px;
  color: #f56c6c;
  line-height: 1.5;
  text-align: left;
  word-break: break-all;
}
.save-progress__hint {
  margin: 10px 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
