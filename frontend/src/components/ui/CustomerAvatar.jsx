import { User } from "lucide-react";
import { useState } from "react";

export const CustomerAvatar = ({
  customer,
  sizeClass = "h-7 w-7",
  iconClass = "h-4 w-4 text-ivory",
}) => {
  const [failedUrl, setFailedUrl] = useState("");
  const avatarUrl = customer?.avatar || "";

  if (avatarUrl && failedUrl !== avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={customer?.name || "Profile"}
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(avatarUrl)}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-emerald-400/60`}
      />
    );
  }

  return <User className={iconClass} aria-hidden="true" />;
};
