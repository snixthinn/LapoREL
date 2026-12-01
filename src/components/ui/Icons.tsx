import {
  ArrowLeft,
  ArrowRight,
  ArrowsClockwise,
  BookOpen,
  Buildings,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  CaretUpDown,
  ChartBar,
  Check,
  CheckCircle,
  Clock,
  ClockCounterClockwise,
  Compass,
  Copy,
  DownloadSimple,
  Export,
  Eye,
  EyeSlash,
  FileText,
  Info,
  Key,
  List,
  Lock,
  MagnifyingGlass,
  MapTrifold,
  Minus,
  NotePencil,
  Paperclip,
  Plus,
  ShieldCheck,
  SidebarSimple,
  SignOut,
  SlidersHorizontal,
  Table,
  TrendUp,
  UploadSimple,
  UserPlus,
  Users,
  WarningCircle,
  X,
  XCircle,
} from "@phosphor-icons/react/ssr";

/** Thin wrapper over Phosphor Icons: consistent regular stroke, sized via `.icon` (`1em`), decorative by default. */
type P = { className?: string };

const cn = (c?: string) => (c ? `icon ${c}` : "icon");

export const IconMap = (p: P) => <MapTrifold className={cn(p.className)} aria-hidden="true" />;
export const IconPencil = (p: P) => <NotePencil className={cn(p.className)} aria-hidden="true" />;
export const IconShield = (p: P) => <ShieldCheck className={cn(p.className)} aria-hidden="true" />;
export const IconSignOut = (p: P) => <SignOut className={cn(p.className)} aria-hidden="true" />;
export const IconMenu = (p: P) => <List className={cn(p.className)} aria-hidden="true" />;
export const IconClose = (p: P) => <X className={cn(p.className)} aria-hidden="true" />;
export const IconCheck = (p: P) => <CheckCircle className={cn(p.className)} aria-hidden="true" />;
export const IconClock = (p: P) => <Clock className={cn(p.className)} aria-hidden="true" />;
export const IconX = (p: P) => <XCircle className={cn(p.className)} aria-hidden="true" />;
export const IconPlus = (p: P) => <Plus className={cn(p.className)} aria-hidden="true" />;
export const IconMinus = (p: P) => <Minus className={cn(p.className)} aria-hidden="true" />;
export const IconReset = (p: P) => <ArrowsClockwise className={cn(p.className)} aria-hidden="true" />;
export const IconSortUp = (p: P) => <CaretUp className={cn(p.className)} aria-hidden="true" />;
export const IconSortDown = (p: P) => <CaretDown className={cn(p.className)} aria-hidden="true" />;
export const IconSort = (p: P) => <CaretUpDown className={cn(p.className)} aria-hidden="true" />;
export const IconCaretLeft = (p: P) => <CaretLeft className={cn(p.className)} aria-hidden="true" />;
export const IconCaretRight = (p: P) => <CaretRight className={cn(p.className)} aria-hidden="true" />;
export const IconSidebar = (p: P) => <SidebarSimple className={cn(p.className)} aria-hidden="true" />;
export const IconTable = (p: P) => <Table className={cn(p.className)} aria-hidden="true" />;
export const IconCopy = (p: P) => <Copy className={cn(p.className)} aria-hidden="true" />;
export const IconCopied = (p: P) => <Check className={cn(p.className)} aria-hidden="true" />;
export const IconUpload = (p: P) => <UploadSimple className={cn(p.className)} aria-hidden="true" />;
export const IconLock = (p: P) => <Lock className={cn(p.className)} aria-hidden="true" />;
export const IconSearch = (p: P) => <MagnifyingGlass className={cn(p.className)} aria-hidden="true" />;
export const IconArrowRight = (p: P) => <ArrowRight className={cn(p.className)} aria-hidden="true" />;
export const IconArrowLeft = (p: P) => <ArrowLeft className={cn(p.className)} aria-hidden="true" />;
export const IconInfo = (p: P) => <Info className={cn(p.className)} aria-hidden="true" />;
export const IconFile = (p: P) => <FileText className={cn(p.className)} aria-hidden="true" />;
export const IconDownload = (p: P) => <DownloadSimple className={cn(p.className)} aria-hidden="true" />;
export const IconEye = (p: P) => <Eye className={cn(p.className)} aria-hidden="true" />;
export const IconEyeSlash = (p: P) => <EyeSlash className={cn(p.className)} aria-hidden="true" />;
export const IconPaperclip = (p: P) => <Paperclip className={cn(p.className)} aria-hidden="true" />;
export const IconChartBar = (p: P) => <ChartBar className={cn(p.className)} aria-hidden="true" />;
export const IconWarning = (p: P) => <WarningCircle className={cn(p.className)} aria-hidden="true" />;
export const IconBuildings = (p: P) => <Buildings className={cn(p.className)} aria-hidden="true" />;
export const IconTrendUp = (p: P) => <TrendUp className={cn(p.className)} aria-hidden="true" />;
export const IconCompass = (p: P) => <Compass className={cn(p.className)} aria-hidden="true" />;
export const IconBook = (p: P) => <BookOpen className={cn(p.className)} aria-hidden="true" />;
export const IconAudit = (p: P) => <ClockCounterClockwise className={cn(p.className)} aria-hidden="true" />;
export const IconExport = (p: P) => <Export className={cn(p.className)} aria-hidden="true" />;
export const IconSettings = (p: P) => <SlidersHorizontal className={cn(p.className)} aria-hidden="true" />;
export const IconUsers = (p: P) => <Users className={cn(p.className)} aria-hidden="true" />;
export const IconUserPlus = (p: P) => <UserPlus className={cn(p.className)} aria-hidden="true" />;
export const IconKey = (p: P) => <Key className={cn(p.className)} aria-hidden="true" />;

/** LapoRel emblem: concentric signal arches rising into a dual navy-and-teal plume. */
export function BrandMark({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <rect width="36" height="36" rx="8" fill="#f4f8fc" />
      <path d="M7.5 29.5 A10.8 10.8 0 0 1 16.4 18.8" fill="none" stroke="#183558" strokeWidth="2.3" strokeLinecap="butt" />
      <path d="M28.5 29.5 A10.8 10.8 0 0 0 21.8 19.4" fill="none" stroke="#0d8a81" strokeWidth="2.3" strokeLinecap="butt" />
      <path d="M10.9 29.5 A7.4 7.4 0 0 1 16.5 22.1" fill="none" stroke="#0d8a81" strokeWidth="2.2" strokeLinecap="butt" />
      <path d="M25.1 29.5 A7.4 7.4 0 0 0 20.6 22.7" fill="none" stroke="#183558" strokeWidth="2.2" strokeLinecap="butt" />
      <path d="M14.2 29.5 A4.1 4.1 0 0 1 17.6 25.4" fill="none" stroke="#183558" strokeWidth="2.1" strokeLinecap="butt" />
      <path d="M21.8 29.5 A4.1 4.1 0 0 0 18.9 25.5" fill="none" stroke="#0d8a81" strokeWidth="2.1" strokeLinecap="butt" />
      <path
        d="M16.9 24.4 C19.6 20.4 19.6 16.4 16.4 12.6 C14.9 10.8 14.9 8.7 16.4 6.7 C15.2 9.1 16.1 11.4 18.0 13.7 C20.8 17.1 20.6 20.8 17.8 24.6 Z"
        fill="#183558"
      />
      <path
        d="M18.6 24.2 C22.3 20.0 22.4 15.8 19.2 12.0 C17.7 10.2 17.7 8.1 19.4 5.4 C18.1 8.5 18.9 10.9 20.8 13.3 C24.0 17.2 23.4 21.1 19.5 24.6 Z"
        fill="#0d8a81"
      />
    </svg>
  );
}
