import React from "react";

export interface IrisEyeMarkProps {
  className?: string;
}

/**
 * Marca vetorial limpa do olho da Íris (sem anel orbital externo ou ponto flutuante),
 * utilizando a geometria e os gradientes oficiais de `IrisIntro`.
 */
export function IrisEyeMark({ className }: IrisEyeMarkProps) {
  const uid = React.useId().replace(/:/g, "");
  const gid = (name: string) => `iris-mark-${name}-${uid}`;

  return (
    <svg
      aria-hidden="true"
      viewBox="55 150 885 570"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id={gid("orbit-grad")} x1="15%" y1="15%" x2="88%" y2="75%">
          <stop offset="0%" stopColor="#224552" />
          <stop offset="35%" stopColor="#3B4954" />
          <stop offset="65%" stopColor="#8B483C" />
          <stop offset="100%" stopColor="#BD452F" />
        </linearGradient>

        <linearGradient id={gid("teal-outer-grad")} x1="32%" y1="5%" x2="48%" y2="95%">
          <stop offset="0%" stopColor="#399CAD" />
          <stop offset="22%" stopColor="#247387" />
          <stop offset="52%" stopColor="#134C5E" />
          <stop offset="82%" stopColor="#092C3C" />
          <stop offset="100%" stopColor="#051C2B" />
        </linearGradient>

        <linearGradient id={gid("teal-inner-grad")} x1="25%" y1="8%" x2="72%" y2="92%">
          <stop offset="0%" stopColor="#144454" />
          <stop offset="38%" stopColor="#0D3140" />
          <stop offset="72%" stopColor="#082332" />
          <stop offset="100%" stopColor="#041522" />
        </linearGradient>

        <radialGradient id={gid("teal-soft-luminance")} cx="76%" cy="54%" r="36%" fx="80%" fy="54%">
          <stop offset="0%" stopColor="#35A8B8" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#1A6A7C" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#092938" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={gid("top-bridge-grad")} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#1A4F5F" stopOpacity="0" />
          <stop offset="28%" stopColor="#5A6C72" stopOpacity="0.72" />
          <stop offset="56%" stopColor="#BF846E" stopOpacity="0.90" />
          <stop offset="82%" stopColor="#E47A4C" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#F68240" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={gid("orange-outer-grad")} x1="25%" y1="10%" x2="78%" y2="85%">
          <stop offset="0%" stopColor="#F68B46" />
          <stop offset="35%" stopColor="#F77B35" />
          <stop offset="72%" stopColor="#F16626" />
          <stop offset="100%" stopColor="#E4521E" />
        </linearGradient>

        <linearGradient id={gid("orange-tail-grad")} x1="78%" y1="18%" x2="18%" y2="94%">
          <stop offset="0%" stopColor="#F06424" />
          <stop offset="36%" stopColor="#F48244" />
          <stop offset="68%" stopColor="#FCCEB2" />
          <stop offset="86%" stopColor="#F7A77C" />
          <stop offset="100%" stopColor="#DC5326" />
        </linearGradient>

        <linearGradient id={gid("orange-recess-grad")} x1="15%" y1="15%" x2="82%" y2="85%">
          <stop offset="0%" stopColor="#B83B18" stopOpacity="0.92" />
          <stop offset="52%" stopColor="#DC4B1D" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#F26C2C" stopOpacity="0" />
        </linearGradient>

        <radialGradient id={gid("core-base-grad")} cx="50%" cy="50%" r="52%">
          <stop offset="0%" stopColor="#170726" />
          <stop offset="62%" stopColor="#12041E" />
          <stop offset="100%" stopColor="#0B0115" />
        </radialGradient>

        <radialGradient id={gid("core-subtle-teal-edge")} cx="24%" cy="76%" r="32%">
          <stop offset="0%" stopColor="#228B9C" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#12041E" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={gid("core-subtle-warm-edge")} cx="76%" cy="28%" r="34%">
          <stop offset="0%" stopColor="#C4532E" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#12041E" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={gid("secondary-curve-grad")} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C86A54" stopOpacity="0.15" />
          <stop offset="45%" stopColor="#CC5536" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#DC5224" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <g>
        <path
          d="M 80 418 C 155 322, 288 196, 488 196 C 518 196, 548 202, 568 212 C 535 232, 502 252, 476 268 C 402 288, 365 348, 365 415 C 365 498, 422 562, 526 578 C 368 632, 198 572, 80 418 Z"
          fill={`url(#${gid("teal-outer-grad")})`}
        />
        <path
          d="M 488 196 C 356 206, 268 292, 268 392 C 268 492, 354 574, 522 574 C 422 558, 365 496, 365 415 C 365 348, 402 288, 476 268 C 506 244, 536 222, 568 212 C 545 201, 518 196, 488 196 Z"
          fill={`url(#${gid("teal-inner-grad")})`}
        />
        <path
          d="M 488 196 C 356 206, 268 292, 268 392 C 268 492, 354 574, 522 574 C 422 558, 365 496, 365 415 C 365 348, 402 288, 476 268 C 506 244, 536 222, 568 212 C 545 201, 518 196, 488 196 Z"
          fill={`url(#${gid("teal-soft-luminance")})`}
        />
      </g>

      <g>
        <path
          d="M 488 196 C 655 196, 804 282, 905 415 C 818 538, 672 648, 476 672 C 432 676, 392 674, 356 666 C 492 644, 622 562, 678 456 C 702 410, 692 346, 650 302 C 610 262, 558 248, 496 254 C 520 226, 534 206, 488 196 Z"
          fill={`url(#${gid("orange-outer-grad")})`}
        />
        <path
          d="M 488 196 C 632 200, 756 286, 788 408 C 812 500, 742 592, 620 638 C 530 672, 434 676, 356 666 C 496 640, 628 552, 682 448 C 704 402, 692 340, 646 296 C 604 256, 552 246, 496 254 C 522 226, 532 206, 488 196 Z"
          fill={`url(#${gid("orange-tail-grad")})`}
        />
        <path
          d="M 578 268 C 652 288, 718 348, 718 424 C 718 498, 656 556, 582 582 C 638 532, 682 476, 682 412 C 682 348, 642 294, 578 268 Z"
          fill={`url(#${gid("orange-recess-grad")})`}
        />
        <path
          d="M 412 202 C 470 194, 545 195, 608 208 C 578 232, 542 250, 496 262 C 456 265, 424 276, 396 294 C 402 252, 408 222, 412 202 Z"
          fill={`url(#${gid("top-bridge-grad")})`}
        />
      </g>

      <path
        d="M 302 216 A 352 320 0 1 1 750 701"
        fill="none"
        stroke={`url(#${gid("orbit-grad")})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      <path
        d="M 594 278 C 542 252, 466 260, 414 306 C 374 342, 363 384, 363 415 C 363 488, 412 548, 486 572 C 538 588, 598 568, 642 522 C 594 554, 534 560, 484 534 C 436 508, 408 464, 408 412 C 408 348, 448 294, 508 276 C 536 268, 566 270, 594 278 Z"
        fill="#FFFFFF"
      />

      <g>
        <path
          d="M 142 522 C 204 606, 294 658, 396 668"
          fill="none"
          stroke={`url(#${gid("secondary-curve-grad")})`}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M 486 572 C 540 588, 600 568, 644 520"
          fill="none"
          stroke="#1E4B5A"
          strokeWidth="1.6"
          strokeOpacity="0.55"
          strokeLinecap="round"
        />
      </g>

      <g>
        <circle cx="550" cy="412" r="143" fill={`url(#${gid("core-base-grad")})`} />
        <circle cx="550" cy="412" r="143" fill={`url(#${gid("core-subtle-teal-edge")})`} />
        <circle cx="550" cy="412" r="143" fill={`url(#${gid("core-subtle-warm-edge")})`} />
      </g>

      <path
        d="M 554 352 C 558 394, 574 409, 614 413 C 574 417, 558 432, 554 474 C 550 432, 534 417, 494 413 C 534 409, 550 394, 554 352 Z"
        fill="#FFFFFF"
      />

      <circle cx="876.5" cy="274" r="23" fill="#DD4119" />
    </svg>
  );
}
