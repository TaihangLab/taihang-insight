<template>
  <div id="UiHeader">
    <el-menu router
      :default-active="activeIndex"
      menu-trigger="click"
      background-color="#ffffff"
      text-color="#333333"
      active-text-color="#1A6DFF"
      mode="horizontal"
      :unique-opened="true"
      class="modern-menu">

      <!-- Logo区域 -->
      <div class="logo-container">
        <div class="logo-text-container">
          <div class="logo-brand-name">
            <span class="brand-group">铜矿峪矿</span>
          </div>
          <div class="logo-text-right">
            <span class="logo-text">视觉AI平台</span>
            <span class="logo-subtitle"><span class="logo-subtitle-highlight">洞察万象，识图于微</span></span>
          </div>
        </div>
      </div>

      <!-- 监控预警菜单 -->
      <el-submenu index="/monitoring" popper-class="modern-submenu">
        <template slot="title">
          <i class="el-icon-video-camera"></i>
          <span>监控预警</span>
        </template>
        <el-menu-item index="/monitoring/realtime">实时监控</el-menu-item>
        <el-menu-item index="/monitoring/playback">录像回放</el-menu-item>
        <el-menu-item index="/monitoring/statistics">统计分析</el-menu-item>
        <el-menu-item index="/monitoring/warningArchive">预警档案</el-menu-item>
        <el-menu-item index="/monitoring/warningManage">预警管理</el-menu-item>
      </el-submenu>

      <!-- 设备管理菜单 -->
      <el-submenu index="/deviceManage" popper-class="modern-submenu">
        <template slot="title">
          <i class="el-icon-cpu"></i>
          <span>设备配置</span>
        </template>
        <el-menu-item index="/deviceManage/organizations">组织管理</el-menu-item>
        <el-menu-item index="/deviceManage/devices">设备接入</el-menu-item>
        <el-menu-item index="/deviceManage/points">点位管理</el-menu-item>
        <el-menu-item index="/deviceManage/recordPlan">点位录像计划</el-menu-item>
        <el-menu-item index="/deviceManage/camera">AI 摄像头</el-menu-item>
      </el-submenu>

      <!-- 技能管理菜单 -->
      <el-submenu index="/skillManage" popper-class="modern-submenu">
        <template slot="title">
          <i class="el-icon-magic-stick"></i>
          <span>技能管理</span>
        </template>
        <el-menu-item index="/skillManage/skillList">技能列表</el-menu-item>
        <el-menu-item index="/skillManage/multimodalReview">多模态大模型复判</el-menu-item>
        <el-menu-item index="/skillManage/runPlan">技能运行计划</el-menu-item>
      </el-submenu>

      <!-- 模型管理：点开就是模型目录，不再套一层列表 -->
      <el-menu-item index="/modelManage">
        <i class="el-icon-s-platform"></i>
        <span>模型管理</span>
      </el-menu-item>

      <!-- 可视中心菜单 -->
      <el-submenu index="/visualAI" popper-class="modern-submenu">
        <template slot="title">
          <i class="el-icon-view"></i>
          <span>可视中心</span>
        </template>
        <el-menu-item index="/visualCenter">可视中心首页</el-menu-item>
        <el-menu-item index="/algorithmInference">AI智算中心</el-menu-item>
      </el-submenu>



      <div v-if="username" class="user-menu">
        <el-avatar :size="28" icon="el-icon-user" class="user-avatar"></el-avatar>
        <span class="platform-user-name">{{ username }}</span>
      </div>
    </el-menu>
  </div>
</template>

<script>
import { platformUserName } from '../utils/platformUser'
import {Notification} from 'element-ui';

export default {
  name: "UiHeader",
  components: {Notification},
  data() {
    const path = (this.$route && this.$route.path) || '/';
    const secondSlash = path.indexOf('/', 1);
    const activeIndex = secondSlash > 0 ? path.substring(0, secondSlash) : path;
    return {
      username: platformUserName(),
      activeIndex,
    };
  },
  created() {
    if (this.$route.path.startsWith("/channelList")) {
      this.activeIndex = "/deviceList";
    }
  },
  mounted() {
    // 添加通道管理菜单的特殊处理
    this.$nextTick(() => {
      // 获取到通道管理的菜单项
      const channelSubmenu = document.querySelector('.el-submenu[index="/channel"]');
      if (channelSubmenu) {
        const channelTitle = channelSubmenu.querySelector('.el-submenu__title');
        if (channelTitle) {
          // 阻止点击通道管理时的冒泡，防止触发父菜单的关闭
          channelTitle.addEventListener('click', (e) => {
            e.stopPropagation();
          });
        }
      }
    });
  },
  methods: {
    openDoc() {
      console.log(process.env.BASE_API)
      window.open(!!process.env.BASE_API ? process.env.BASE_API + "/doc.html" : "/doc.html")
    }
  },
  destroyed() {
    // 组件销毁时的清理工作
  },

}

</script>
<style>
#UiHeader {
  width: 100%;
  padding: 0;
  margin: 0;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  font-family: "OPPO Sans", "Source Han Sans SC", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif;
}

/* 现代化菜单 */
.modern-menu {
  width: 100%;
  padding: 0;
  margin: 0;
  border-right: none;
  border-bottom: none;
  display: flex;
  align-items: center;
  height: 60px;
  background-color: #ffffff;
  box-shadow: 0 1px 4px #0015292b;
  position: relative;
  overflow: hidden;
}

/* Logo样式 */
.logo-container {
  display: flex;
  align-items: center;
  padding: 0 20px;
  margin-right: 20px;
  height: 60px;
  border-right: 1px solid rgba(0, 0, 0, 0.06);
  position: relative;
  z-index: 2;
}

.logo-text-container {
  display: flex;
  flex-direction: row;
  align-items: center;
  line-height: 1.2;
  gap: 12px;
}

.logo-brand-name {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  color: #333333;
  font-size: 16px;
  font-weight: 700;
  border-right: 1px solid rgba(0, 0, 0, 0.08);
  padding-right: 12px;
  height: auto;
  gap: 0;
}

.brand-group {
  letter-spacing: 1px;
  line-height: 1.2;
  white-space: nowrap;
}

.brand-dot {
  font-size: 8px;
  color: #00BFFF;
  text-shadow: 0 0 10px rgba(0, 191, 255, 0.8);
  margin: 0;
  line-height: 1;
  align-self: center;
  width: 8px;
  text-align: center;
}

.logo-text-right {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.logo-text {
  color: #333333;
  font-size: 18px;
  font-weight: 700;
  white-space: nowrap;
  letter-spacing: 0.5px;
  position: relative;
  margin-bottom: 2px;
}

.logo-subtitle {
  color: rgba(51, 51, 51, 0.55);
  font-size: 12px;
  font-weight: 400;
  white-space: nowrap;
  letter-spacing: 0.3px;
  opacity: 1;
  transition: all 0.3s ease;
}

.logo-subtitle-highlight {
  font-size: 12px;
  font-weight: 400;
  color: rgba(51, 51, 51, 0.55);
  opacity: 1;
}

.logo-container:hover .logo-brand-name,
.logo-container:hover .brand-group,
.logo-container:hover .logo-subtitle,
.logo-container:hover .logo-subtitle-highlight {
  color: #1A6DFF;
}

.logo-text::after {
  content: '';
  position: absolute;
  bottom: -2px;
  left: 0;
  width: 0;
  height: 2px;
  background: #1A6DFF;
  transition: width 0.3s ease;
}

.logo-container:hover .logo-text::after {
  width: 100%;
}

/* 用户菜单 */
.user-menu {
  margin-left: auto !important;
  position: relative;
  z-index: 2;
}

.user-menu {
  display: flex;
  align-items: center;
  height: 60px;
  padding: 0 20px;
  color: #333333;
}

.platform-user-name {
  font-size: 14px;
}

.user-avatar {
  margin-right: 8px;
  background: #1A6DFF;
  border: none;
  transition: all 0.3s ease;
}

/* 样式已移除，不再需要switch-label */

/* 菜单项样式 */
.modern-menu .el-menu-item,
.modern-menu .el-submenu__title {
  height: 60px;
  line-height: 60px;
  padding: 0 15px;
  font-size: 14px;
  transition: all 0.3s ease;
  position: relative;
  z-index: 2;
  border-radius: 4px;
  margin: 0 2px;
}

.modern-menu .el-menu-item:hover,
.modern-menu .el-submenu__title:hover {
  background: rgba(26, 109, 255, 0.08) !important;
  color: #1A6DFF !important;
}

.modern-menu .el-menu-item i,
.modern-menu .el-submenu__title i {
  margin-right: 5px;
  font-size: 18px;
  vertical-align: middle;
  transition: all 0.3s ease;
}

.modern-menu .el-menu-item:hover i,
.modern-menu .el-submenu__title:hover i {
  color: #1A6DFF;
}

/* 子菜单样式 */
.modern-submenu {
  background: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.06) !important;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 21, 41, 0.12);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modern-submenu .el-menu-item {
  color: #333333 !important;
  height: 40px;
  line-height: 40px;
  padding: 0 15px;
  transition: all 0.3s ease;
  border-radius: 4px;
  margin: 2px 4px;
}

.modern-submenu .el-menu-item:hover {
  background: rgba(26, 109, 255, 0.08) !important;
  color: #1A6DFF !important;
}

.modern-submenu .el-menu-item.is-active {
  background: rgba(26, 109, 255, 0.1) !important;
  color: #1A6DFF !important;
  border-left: 3px solid #1A6DFF;
}

/* 嵌套子菜单 */
.nested-submenu {
  min-width: 150px;
}

/* 活动状态样式 */
#UiHeader .el-menu-item.is-active {
  color: #1A6DFF !important;
  background: transparent !important;
  border-bottom: 3px solid #1A6DFF;
  position: relative;
}

#UiHeader .el-submenu.is-active .el-submenu__title {
  color: #1A6DFF !important;
  background: transparent !important;
  border-bottom: 3px solid #1A6DFF;
}

#UiHeader .el-submenu.is-active .el-submenu__icon-arrow {
  color: #1A6DFF !important;
}

/* 箭头图标位置调整 */
.el-submenu__icon-arrow {
  margin-top: 0;
  font-size: 12px;
  margin-left: 5px;
  transition: all 0.3s ease;
}

.el-submenu:hover .el-submenu__icon-arrow {
  transform: rotate(180deg);
}

/* 调整菜单响应式行为 */
@media screen and (max-width: 1200px) {
  .modern-menu .el-menu-item,
  .modern-menu .el-submenu__title {
    padding: 0 10px;
  }

  .logo-container {
    padding: 0 10px;
    margin-right: 10px;
  }

  .logo-text {
    font-size: 16px;
  }
}

@media screen and (max-width: 992px) {
  .modern-menu .el-menu-item span,
  .modern-menu .el-submenu__title span {
    display: none;
  }

  .modern-menu .el-menu-item i,
  .modern-menu .el-submenu__title i {
    margin-right: 0;
    font-size: 20px;
  }

  .logo-text {
    display: none;
  }
}

@media screen and (max-width: 768px) {
  .logo-container {
    min-width: auto;
    padding: 0 15px;
  }

  .logo-text-container {
    flex-direction: column;
    gap: 8px;
  }

  .logo-brand-name {
    flex-direction: row;
    border-right: none;
    border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    padding-right: 0;
    padding-bottom: 4px;
    height: auto;
    width: 100%;
    justify-content: center;
    gap: 4px;
  }

  .logo-text {
    font-size: 14px;
    display: block;
  }

  .logo-subtitle-highlight {
    font-size: 11px;
  }
}

/* 动画定义 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
