import type { ReactNode, SVGAttributes } from 'react'

// Slant's icon pack: line icons on a 24-unit grid with a 2-unit round stroke,
// leaning back 9° like the slanted pixel (or upright on request), drawn after Lucide
// (https://lucide.dev, ISC, © Lucide Contributors), so consumers need no icon
// library. Each one is its own export, named with an Icon suffix so it never
// shadows a component (MenuIcon beside Menu), and tree-shakes on its own.
// TUTNKit's SlantIcon maps the same names to SF Symbols, slanted the same way.
export type IconProps = SVGAttributes<SVGSVGElement> & {
  // Width and height, in pixels or any CSS length ('1em' follows the text).
  size?: number | string
  // Announced to screen readers (role="img"); omitted, the icon is aria-hidden.
  label?: string
  // Draws the icon straight, without the 9° lean.
  upright?: boolean
}

export type IconComponent = ((props: IconProps) => ReactNode) & { displayName: string }

// --sl-slant (skewX 9°) about the grid's centre: the bottom moves right, the
// top leans left. It lives in the drawing, not on the svg, so a CSS transform
// on the icon (a rotated chevron) still composes with it, and the svg lets
// the leaning corners overflow instead of clipping them.
const slant = 'translate(-1.9 0) skewX(9)'

function icon(name: string, children: ReactNode): IconComponent {
  function Icon({ size = 16, label, upright, ...rest }: IconProps) {
    const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
      strokeLinecap="round" strokeLinejoin="round" overflow="visible" focusable="false" {...a11y} {...rest}><g transform={upright ? undefined : slant}>{children}</g></svg>
  }
  Icon.displayName = name
  return Icon
}

// Arrows and chevrons
export const ChevronUpIcon = icon('ChevronUpIcon', <path d="m18 15-6-6-6 6" />)
export const ChevronDownIcon = icon('ChevronDownIcon', <path d="m6 9 6 6 6-6" />)
export const ChevronLeftIcon = icon('ChevronLeftIcon', <path d="m15 18-6-6 6-6" />)
export const ChevronRightIcon = icon('ChevronRightIcon', <path d="m9 18 6-6-6-6" />)
export const ArrowUpIcon = icon('ArrowUpIcon', <><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></>)
export const ArrowDownIcon = icon('ArrowDownIcon', <><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></>)
export const ArrowLeftIcon = icon('ArrowLeftIcon', <><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>)
export const ArrowRightIcon = icon('ArrowRightIcon', <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>)
export const ArrowUpRightIcon = icon('ArrowUpRightIcon', <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>)
export const ArrowUpDownIcon = icon('ArrowUpDownIcon', <><path d="m21 16-4 4-4-4" /><path d="M17 20V4" /><path d="m3 8 4-4 4 4" /><path d="M7 4v16" /></>)
export const SortAZIcon = icon('SortAZIcon', <><path d="m3 16 4 4 4-4" /><path d="M7 20V4" /><path d="M20 8h-5" /><path d="M15 10V6.5a2.5 2.5 0 0 1 5 0V10" /><path d="M15 14h5l-5 6h5" /></>)
export const CornerDownLeftIcon = icon('CornerDownLeftIcon', <><path d="M20 4v7a4 4 0 0 1-4 4H4" /><path d="m9 10-5 5 5 5" /></>)
export const ExternalLinkIcon = icon('ExternalLinkIcon', <><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>)

// Actions
export const CheckIcon = icon('CheckIcon', <path d="M20 6 9 17l-5-5" />)
export const CheckCheckIcon = icon('CheckCheckIcon', <><path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" /></>)
export const XIcon = icon('XIcon', <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>)
export const PlusIcon = icon('PlusIcon', <><path d="M5 12h14" /><path d="M12 5v14" /></>)
export const MinusIcon = icon('MinusIcon', <path d="M5 12h14" />)
export const SearchIcon = icon('SearchIcon', <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>)
export const FilterIcon = icon('FilterIcon', <path d="M22 3H2l8 9.46V19l4 2v-8.54z" />)
export const CopyIcon = icon('CopyIcon', <><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2" /></>)
export const PencilIcon = icon('PencilIcon', <><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z" /><path d="m15 5 4 4" /></>)
export const TrashIcon = icon('TrashIcon', <><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>)
export const DownloadIcon = icon('DownloadIcon', <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></>)
export const UploadIcon = icon('UploadIcon', <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5" /><path d="M12 3v12" /></>)
export const SendIcon = icon('SendIcon', <><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></>)
export const LinkIcon = icon('LinkIcon', <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>)
export const UndoIcon = icon('UndoIcon', <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></>)
export const RefreshIcon = icon('RefreshIcon', <><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></>)
export const MoreIcon = icon('MoreIcon', <><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></>)
export const LogOutIcon = icon('LogOutIcon', <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>)

// Status
export const CircleIcon = icon('CircleIcon', <circle cx="12" cy="12" r="10" />)
export const CircleCheckIcon = icon('CircleCheckIcon', <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>)
export const CircleXIcon = icon('CircleXIcon', <><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></>)
export const CircleAlertIcon = icon('CircleAlertIcon', <><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></>)
export const InfoIcon = icon('InfoIcon', <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></>)
export const TriangleAlertIcon = icon('TriangleAlertIcon', <><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>)
export const ClockIcon = icon('ClockIcon', <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>)
export const BellIcon = icon('BellIcon', <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>)
export const LockIcon = icon('LockIcon', <><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>)
export const EyeIcon = icon('EyeIcon', <><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>)
export const EyeOffIcon = icon('EyeOffIcon', <><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><path d="m2 2 20 20" /></>)
export const StarIcon = icon('StarIcon', <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />)
export const HeartIcon = icon('HeartIcon', <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z" />)

// Files and work
export const FileIcon = icon('FileIcon', <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /></>)
export const FileTextIcon = icon('FileTextIcon', <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></>)
export const FolderIcon = icon('FolderIcon', <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" />)
export const ImageIcon = icon('ImageIcon', <><rect width="18" height="18" x="3" y="3" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" /></>)
export const PaperclipIcon = icon('PaperclipIcon', <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />)
export const InboxIcon = icon('InboxIcon', <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>)
export const LayersIcon = icon('LayersIcon', <><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" /><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" /></>)
export const CalendarIcon = icon('CalendarIcon', <><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M16 2v4" /><path d="M8 2v4" /><path d="M3 10h18" /></>)
export const TagIcon = icon('TagIcon', <><path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" /></>)
export const CodeIcon = icon('CodeIcon', <><path d="m16 18 6-6-6-6" /><path d="m8 6-6 6 6 6" /></>)
export const TerminalIcon = icon('TerminalIcon', <><path d="m4 17 6-6-6-6" /><path d="M12 19h8" /></>)
export const GitBranchIcon = icon('GitBranchIcon', <><path d="M6 3v12" /><circle cx="18" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M18 9a9 9 0 0 1-9 9" /></>)
export const GitPullRequestIcon = icon('GitPullRequestIcon', <><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M13 6h3a2 2 0 0 1 2 2v7" /><path d="M6 9v12" /></>)
export const CommandIcon = icon('CommandIcon', <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />)

// People and messages
export const UserIcon = icon('UserIcon', <><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>)
export const UserPlusIcon = icon('UserPlusIcon', <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6" /><path d="M22 11h-6" /></>)
export const UsersIcon = icon('UsersIcon', <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>)
export const MessageIcon = icon('MessageIcon', <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />)
export const MailIcon = icon('MailIcon', <><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>)

// Layout, media and theme
export const HomeIcon = icon('HomeIcon', <><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></>)
export const MenuIcon = icon('MenuIcon', <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></>)
export const ListIcon = icon('ListIcon', <><path d="M3 6h.01" /><path d="M3 12h.01" /><path d="M3 18h.01" /><path d="M8 6h13" /><path d="M8 12h13" /><path d="M8 18h13" /></>)
export const GridIcon = icon('GridIcon', <><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></>)
export const SidebarIcon = icon('SidebarIcon', <><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /></>)
export const SettingsIcon = icon('SettingsIcon', <><path d="M20 7h-9" /><path d="M14 17H5" /><circle cx="17" cy="17" r="3" /><circle cx="7" cy="7" r="3" /></>)
export const HashIcon = icon('HashIcon', <><path d="M4 9h16" /><path d="M4 15h16" /><path d="M10 3 8 21" /><path d="m16 3-2 18" /></>)
export const GlobeIcon = icon('GlobeIcon', <><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></>)
export const PlayIcon = icon('PlayIcon', <path d="M6 3l14 9-14 9z" />)
export const PauseIcon = icon('PauseIcon', <><rect width="4" height="16" x="6" y="4" rx="1" /><rect width="4" height="16" x="14" y="4" rx="1" /></>)
export const SunIcon = icon('SunIcon', <><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></>)
export const MoonIcon = icon('MoonIcon', <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />)
export const MonitorIcon = icon('MonitorIcon', <><rect width="20" height="14" x="2" y="3" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /></>)

// Chat and AI
export const SparklesIcon = icon('SparklesIcon', <><path d="M9.94 15.5a2 2 0 0 0-1.44-1.44l-6.13-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.13 1.58a.5.5 0 0 1 0 .96l-6.13 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" /></>)
export const StopIcon = icon('StopIcon', <rect width="12" height="12" x="6" y="6" rx="2" fill="currentColor" />)
export const ThumbsUpIcon = icon('ThumbsUpIcon', <><path d="M7 10v12" /><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" /></>)
export const ThumbsDownIcon = icon('ThumbsDownIcon', <><path d="M17 14V2" /><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" /></>)

// Text formatting
export const BoldIcon = icon('BoldIcon', <path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" />)
export const ItalicIcon = icon('ItalicIcon', <><path d="M19 4h-9" /><path d="M14 20H5" /><path d="M15 4 9 20" /></>)
export const ListOrderedIcon = icon('ListOrderedIcon', <><path d="M10 12h11" /><path d="M10 18h11" /><path d="M10 6h11" /><path d="M4 10h2" /><path d="M4 6h1v4" /><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></>)
export const QuoteIcon = icon('QuoteIcon', <><path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" /><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z" /></>)
export const WrapTextIcon = icon('WrapTextIcon', <><path d="m16 16-2 2 2 2" /><path d="M3 12h15a3 3 0 1 1 0 6h-4" /><path d="M3 18h7" /><path d="M3 6h18" /></>)
