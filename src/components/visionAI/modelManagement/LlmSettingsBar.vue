<template>
  <div class="llm-bar">
    <span class="llm-bar-label">大模型地址</span>
    <el-input v-model="form.base_url" size="small" class="llm-bar-url" placeholder="http://qwen4-35b-router.service:8356/v1" clearable />
    <span class="llm-bar-label">模型名称</span>
    <el-input v-model="form.model" size="small" class="llm-bar-model" placeholder="Qwen4-35B-A3B" clearable />
    <el-button type="primary" size="small" :loading="saving" @click="save">保存</el-button>
    <el-button size="small" :loading="testing" @click="testConnection">测试</el-button>
    <span v-if="testMessage" :class="testOk ? 'llm-ok' : 'llm-bad'">{{ testMessage }}</span>
  </div>
</template>

<script>
import { formatApiError, llmSettingsAPI } from '@/components/service/VisionAIService'

export default {
  name: 'LlmSettingsBar',
  data() {
    return {
      form: { base_url: '', model: '' },
      saving: false,
      testing: false,
      testOk: false,
      testMessage: ''
    }
  },
  created() {
    llmSettingsAPI.get().then((res) => {
      const data = res.data || {}
      this.form.base_url = data.base_url || ''
      this.form.model = data.model || ''
    }).catch((e) => {
      this.$message.error(formatApiError(e, '读取大模型地址失败'))
    })
  },
  methods: {
    save() {
      const base_url = (this.form.base_url || '').trim()
      const model = (this.form.model || '').trim()
      if (!base_url || !model) {
        this.$message.warning('请填写大模型地址和模型名称')
        return
      }
      this.saving = true
      llmSettingsAPI.save({ base_url, model }).then((res) => {
        const data = res.data || {}
        this.form.base_url = data.base_url || base_url
        this.form.model = data.model || model
        this.$message.success('大模型地址已保存')
      }).catch((e) => {
        this.$message.error(formatApiError(e, '保存失败'))
      }).finally(() => { this.saving = false })
    },
    testConnection() {
      this.testing = true
      this.testMessage = ''
      llmSettingsAPI.test({
        base_url: this.form.base_url,
        model: this.form.model || 'probe'
      }).then((res) => {
        const data = res.data || {}
        this.testOk = !!data.ok
        this.testMessage = data.message || (data.ok ? '已连通' : '连接失败')
      }).catch((e) => {
        this.testOk = false
        this.testMessage = formatApiError(e, '测试失败')
      }).finally(() => { this.testing = false })
    }
  }
}
</script>

<style scoped>
.llm-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(59, 130, 246, 0.12);
  position: relative;
  z-index: 2;
}
.llm-bar-label {
  color: #334155;
  font-size: 13px;
  font-weight: 600;
}
.llm-bar-url {
  width: 360px;
}
.llm-bar-model {
  width: 180px;
}
.llm-ok {
  color: #3d9e40;
  font-size: 13px;
}
.llm-bad {
  color: #d4380d;
  font-size: 13px;
}
</style>
