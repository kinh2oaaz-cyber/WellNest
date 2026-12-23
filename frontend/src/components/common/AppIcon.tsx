import home from '../../assets/icons8/home.png'
import library from '../../assets/icons8/library.png'
import selfcare from '../../assets/icons8/selfcare.png'
import ai from '../../assets/icons8/ai.png'
import dashboard from '../../assets/icons8/dashboard.png'
import mood from '../../assets/icons8/mood.png'
import habits from '../../assets/icons8/habits.png'
import analytics from '../../assets/icons8/analytics.png'
import search from '../../assets/icons8/search.png'
import menu from '../../assets/icons8/menu.png'
import close from '../../assets/icons8/close.png'
import account from '../../assets/icons8/account.png'
import logout from '../../assets/icons8/logout.png'
import leaf from '../../assets/icons8/leaf.png'
import info from '../../assets/icons8/info.png'
import compass from '../../assets/icons8/compass.png'
import chevronDown from '../../assets/icons8/chevron-down.png'
import mail from '../../assets/icons8/mail.png'

/**
 * One consistent icon family for navigation (Icons8 "m_outlined" pack,
 * forest green). Icons by Icons8 - https://icons8.com
 */
const ICONS = {
  home,
  library,
  selfcare,
  ai,
  dashboard,
  mood,
  habits,
  analytics,
  search,
  menu,
  close,
  account,
  logout,
  leaf,
  info,
  compass,
  'chevron-down': chevronDown,
  mail,
} as const

export type AppIconName = keyof typeof ICONS

export const AppIcon = ({
  name,
  className = 'h-5 w-5',
}: {
  name: AppIconName
  className?: string
}) => (
  <img
    src={ICONS[name]}
    alt=""
    aria-hidden="true"
    width={24}
    height={24}
    className={`${className} flex-shrink-0 object-contain`}
  />
)
