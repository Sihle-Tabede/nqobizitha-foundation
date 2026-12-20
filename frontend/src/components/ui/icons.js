/*
 * Every icon on the site, named for what it means, so the same idea always gets the same picture.
 * They come from React Icons: Lucide shapes for everything we draw, and each brand's own mark for
 * links to it. Show one with <Icon icon={...} />, never on its own.
 */
export {
  // Moving around
  LuArrowRight as GoIcon,
  LuArrowLeft as BackIcon,
  LuArrowUpRight as NewTabIcon,
  LuChevronLeft as PreviousIcon,
  LuChevronRight as NextIcon,
  LuChevronDown as ExpandIcon,
  LuMenu as MenuIcon,
  LuX as CloseIcon,

  // The header
  LuUserRound as AccountIcon,
  LuWifiOff as LowDataIcon,
  LuMapPin as PlaceIcon,
  LuLifeBuoy as HelpIcon,

  // Notices
  LuCircleAlert as PreviewIcon,
  LuInfo as InfoIcon,
  LuCircleCheck as SuccessIcon,
  LuTriangleAlert as WarningIcon,

  // Waiting
  LuLoaderCircle as WaitingIcon,

  // Photos and searching
  LuPause as PauseIcon,
  LuPlay as PlayIcon,
  LuImageOff as NoPhotoIcon,
  LuSearch as SearchIcon,

  // Actions
  LuCheck as DoneIcon,
  LuLink as CopyLinkIcon,
  LuPlus as AddIcon,
  LuPencil as EditIcon,
  LuTrash2 as RemoveIcon,
  LuRotateCcw as StartAgainIcon,
  LuArrowDownToLine as DownloadIcon,
  LuLogOut as SignOutIcon,
  LuCopy as CopyIcon,

  // Accounts
  LuEye as ShowIcon,
  LuEyeOff as HideIcon,
  LuMailCheck as EmailSentIcon,
  LuShieldCheck as SecurityIcon,

  // Sections of the admin workspace
  LuLayoutDashboard as OverviewIcon,
  LuCalendarDays as EventsIcon,
  LuMegaphone as CampaignsIcon,
  LuHeartHandshake as ProgrammesIcon,
  LuImages as PhotosIcon,
  LuBookOpenText as StoriesIcon,
  LuHandHeart as FoundationIcon,
  LuListChecks as CategoriesIcon,
  LuAward as AwardsIcon,
  LuVote as VotingIcon,
  LuHistory as ActivityIcon,
  LuHardDrive as YourDataIcon,
} from 'react-icons/lu'

// The brands' own marks, in the colour of the words beside them.
export {
  SiFacebook as FacebookIcon,
  SiInstagram as InstagramIcon,
  SiWhatsapp as WhatsAppIcon,
  SiX as XIcon,
} from 'react-icons/si'
