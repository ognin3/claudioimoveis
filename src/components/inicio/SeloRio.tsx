import { site } from "@/lib/site";

/** Carimbo da orla. O lettering gira com a rolagem e a paisagem fica fixa. */
export function SeloRio() {
  return (
    <svg className="selo-rio" viewBox="0 0 160 160" aria-hidden fill="none">
      <defs>
        <path id="anel-rio" d="M80 80m-60 0a60 60 0 1 1 120 0a60 60 0 1 1 -120 0" />
      </defs>
      <circle cx="80" cy="80" r="75" stroke="currentColor" opacity=".65" />
      <text fill="currentColor" fontSize="11.7" fontWeight="650" letterSpacing="2.8">
        <textPath href="#anel-rio" textLength="376">
          RIO DE JANEIRO ✦ {site.nome.toLocaleUpperCase("pt-BR")} ✦{" "}
        </textPath>
      </text>
      <g
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="80" cy="80" r="49" strokeWidth="1" opacity=".7" />
        <circle cx="65" cy="69" r="9" />
        <path d="M39 94q11-19 18-12t13 7c12 0 12-37 26-37s9 36 25 42M95 58c-7 5-7 27-17 35M101 69q2 17 9 23M41 95h78M52 101h33m8 0h16m-45 6h26m-17 6h8" />
        <path d="m39 60 54-13v5M72 52v3m-4 0h9l1 5H67Zm-22 34q7-11 12-6" />
      </g>
    </svg>
  );
}
