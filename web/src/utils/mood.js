/**
 * 心情选项（小图标点选式）。value 用于存储，emoji 用于展示，text 用于提示。
 */
export const MOOD_OPTIONS = [
  { value: 'happy', emoji: '😊', text: '开心' },
  { value: 'neutral', emoji: '😐', text: '平常' },
  { value: 'sad', emoji: '😔', text: '低落' },
]

export function moodEmoji(value) {
  const option = MOOD_OPTIONS.find((item) => item.value === value)
  return option ? option.emoji : ''
}

export function moodText(value) {
  const option = MOOD_OPTIONS.find((item) => item.value === value)
  return option ? option.text : value
}
