// 算法平台登录后写在同一主机上的 cookie。视觉页面不再自己编操作人。
export function platformUserName() {
  const matched = document.cookie.match(/(?:^|;\s*)myapp_username=([^;]*)/)
  if (!matched) return ''
  let name = ''
  try {
    name = decodeURIComponent(matched[1])
  } catch (e) {
    name = matched[1]
  }
  name = (name || '').trim()
  if (!name || name === 'myapp') return ''
  return name
}

export function currentOperatorName() {
  return platformUserName() || '系统操作'
}
