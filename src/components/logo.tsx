import Image from "next/image";

/** Logo con versión clara para modo oscuro (se alterna por CSS, sin parpadeo). */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <>
      <Image src="/logo-mahicore.png" alt="MahiCore" width={911} height={319} className={`dark:hidden ${className}`} priority />
      <Image src="/logo-mahicore-oscuro.png" alt="MahiCore" width={911} height={319} className={`hidden dark:block ${className}`} priority />
    </>
  );
}
