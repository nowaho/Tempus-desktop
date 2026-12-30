import logo from "/Logo.png";
import desktopIcon from "/compact.svg";
import { MaskedIcon } from "@/shared/ui";

export function SidebarBrand({ compact }: { compact: boolean }) {
  if (compact) {
    return (
      <MaskedIcon src={desktopIcon} label="Tempus" width={48} height={48} className="self-center" />
    );
  }

  return <img src={logo} alt="Tempus" className="h-[43px] w-[189px] shrink-0 max-w-none" />;
}
