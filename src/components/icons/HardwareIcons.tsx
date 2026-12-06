import React from 'react';
import type { HardwareCategory, HardwareType } from '../../types/architecture';
import { CATEGORY_STYLES } from '../../constants/hardware';

interface HardwareIconProps {
  type: HardwareType;
  category?: HardwareCategory;
  customColor?: string;
  className?: string;
}

export const HardwareIcon: React.FC<HardwareIconProps> = ({
  type,
  category = 'board',
  customColor,
  className = 'w-12 h-10',
}) => {
  if (type === 'custom') {
    const color = customColor || CATEGORY_STYLES[category].accentColor;

    if (category === 'sensor') {
      // Custom precision optical / LiDAR / RF sensor module
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {[28, 36, 44, 52].map((x) => (
            <rect key={x} x={x - 1.1} y="43" width="2.2" height="9" rx="0.8" fill="#FACC15" stroke="#A16207" strokeWidth="0.6" />
          ))}
          <rect x="12" y="7" width="56" height="37" rx="5" fill={color} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.7" />
          <rect x="12" y="7" width="56" height="37" rx="5" fill="#FFFFFF" fillOpacity="0.12" />
          <circle cx="17.5" cy="12.5" r="2" fill="#FEF08A" stroke="#0F172A" strokeOpacity="0.35" strokeWidth="0.8" />
          <circle cx="62.5" cy="12.5" r="2" fill="#FEF08A" stroke="#0F172A" strokeOpacity="0.35" strokeWidth="0.8" />
          {/* Central optical/LiDAR turret */}
          <circle cx="40" cy="25.5" r="13" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="40" cy="25.5" r="8.2" fill={color} fillOpacity="0.85" stroke="#FFFFFF" strokeWidth="1.1" />
          <circle cx="40" cy="25.5" r="3.5" fill="#0F172A" />
          <circle cx="37.5" cy="23" r="1.4" fill="#FFFFFF" fillOpacity="0.9" />
          {/* Scan waves */}
          <path d="M56 18a11 11 0 0 1 0 15" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.9" />
          <path d="M24 18a11 11 0 0 0 0 15" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.9" />
        </svg>
      );
    }

    if (category === 'wiring') {
      // Custom carrier / expander PCB module
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="6" y="7" width="68" height="42" rx="4.5" fill={color} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.8" />
          <rect x="11" y="10" width="58" height="7.5" rx="1.5" fill="#0F172A" fillOpacity="0.82" />
          <rect x="11" y="38.5" width="58" height="7.5" rx="1.5" fill="#0F172A" fillOpacity="0.82" />
          {Array.from({ length: 8 }).map((_, i) => (
            <React.Fragment key={i}>
              <circle cx={15.5 + i * 7} cy="13.75" r="1.8" fill="#FACC15" />
              <circle cx={15.5 + i * 7} cy="42.25" r="1.8" fill="#FACC15" />
            </React.Fragment>
          ))}
          {/* Center bus traces & IC */}
          <path d="M16 28H64M26 23H54M26 33H54" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="31" y="21" width="18" height="14" rx="2" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.2" />
          <rect x="35" y="24.5" width="10" height="7" rx="1" fill={color} />
        </svg>
      );
    }

    if (category === 'actuator') {
      // Custom drive / actuator output module
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path d="M6 22h10" stroke="#EF4444" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M6 34h10" stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" />
          <rect x="15" y="9" width="50" height="38" rx="5" fill={color} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.8" />
          <rect x="20" y="14" width="40" height="28" rx="3" fill="#0F172A" fillOpacity="0.18" />
          {/* Rotor / output emblem */}
          <circle cx="40" cy="28" r="11" fill="#FFFFFF" fillOpacity="0.95" stroke="#0F172A" strokeOpacity="0.35" strokeWidth="1.4" />
          <circle cx="40" cy="28" r="5" fill={color} />
          <path d="M40 19v3M40 34v3M31 28h3M46 28h3" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="58" cy="16" r="2" fill="#4ADE80" />
        </svg>
      );
    }

    if (category === 'network') {
      // Custom RF / wireless / gateway / power module
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {[19, 25, 31, 37].map((y) => (
            <rect key={y} x="7" y={y - 1.1} width="10" height="2.2" rx="0.8" fill="#FACC15" stroke="#A16207" strokeWidth="0.6" />
          ))}
          <rect x="16" y="8" width="55" height="40" rx="5" fill={color} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.8" />
          <rect x="22" y="14" width="32" height="28" rx="3" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
          {/* Signal waves on RF shield */}
          <circle cx="33" cy="33" r="2.2" fill={color} />
          <path d="M33 27a6 6 0 0 1 6 6" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M33 21.5a11.5 11.5 0 0 1 11.5 11.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          {/* Right PCB meander antenna */}
          <path
            d="M59 15H65V20H60V25H65V30H60V35H65V40H59"
            stroke="#FACC15"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }

    // Default: 'board' — Custom AI/Compute/MCU PCB (e.g. Jetson Orin, FPGA, Custom Carrier)
    return (
      <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        {/* Custom-colored PCB */}
        <rect x="6" y="7" width="64" height="42" rx="4.5" fill={color} stroke="#0F172A" strokeOpacity="0.45" strokeWidth="1.8" />
        {/* Gold mounting holes */}
        <circle cx="11.5" cy="12.5" r="2" fill="#FEF08A" stroke="#A16207" strokeWidth="0.9" />
        <circle cx="64.5" cy="12.5" r="2" fill="#FEF08A" stroke="#A16207" strokeWidth="0.9" />
        <circle cx="11.5" cy="43.5" r="2" fill="#FEF08A" stroke="#A16207" strokeWidth="0.9" />
        <circle cx="64.5" cy="43.5" r="2" fill="#FEF08A" stroke="#A16207" strokeWidth="0.9" />
        {/* Top GPIO pin header */}
        <rect x="17" y="9.5" width="42" height="5.5" rx="1" fill="#0F172A" />
        {Array.from({ length: 11 }).map((_, i) => (
          <circle key={i} cx={20 + i * 3.6} cy="12.25" r="1" fill="#FACC15" />
        ))}
        {/* Central dark SoC / AI module with finned heatsink lines */}
        <rect x="23" y="19" width="24" height="22" rx="2.5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="1.3" />
        {[27, 31, 35, 39, 43].map((x) => (
          <line key={x} x1={x} y1="22" x2={x} y2="38" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
        ))}
        {/* Right I/O ports */}
        <rect x="62" y="17" width="12" height="9.5" rx="1.4" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
        <rect x="62" y="30" width="12" height="9.5" rx="1.4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
        {/* Status LED */}
        <circle cx="14" cy="30" r="2" fill="#4ADE80" />
      </svg>
    );
  }

  switch (type) {
    /* =========================
       1. 메인 보드 & MCU
    ========================= */
    case 'raspberry-pi':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="4" y="6" width="62" height="44" rx="5" fill="#16A34A" stroke="#14532D" strokeWidth="1.8" />
          <circle cx="9.5" cy="11.5" r="2.2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="60.5" cy="11.5" r="2.2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="9.5" cy="44.5" r="2.2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <circle cx="60.5" cy="44.5" r="2.2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
          <rect x="14" y="8.5" width="42" height="7" rx="1.2" fill="#1E293B" />
          {Array.from({ length: 12 }).map((_, i) => (
            <React.Fragment key={i}>
              <circle cx={16.5 + i * 3.35} cy={10.8} r="0.95" fill="#FACC15" />
              <circle cx={16.5 + i * 3.35} cy={13.4} r="0.95" fill="#FACC15" />
            </React.Fragment>
          ))}
          <rect x="22" y="21" width="16" height="16" rx="2" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="25.5" y="24.5" width="9" height="9" rx="1" fill="#475569" />
          <path d="M27 29h6M30 26v6" stroke="#CBD5E1" strokeWidth="0.9" strokeLinecap="round" />
          <rect x="8.5" y="20" width="9.5" height="12" rx="1.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          <rect x="42" y="22" width="4.5" height="15" rx="1" fill="#0F172A" />
          <rect x="43.5" y="23.5" width="1.5" height="12" fill="#E2E8F0" />
          <rect x="15" y="47" width="8" height="4" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
          <rect x="28" y="47" width="6.5" height="4" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
          <rect x="38" y="47" width="6.5" height="4" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
          <rect x="59" y="13" width="15" height="11" rx="1.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.3" />
          <rect x="65" y="15.5" width="7" height="6" rx="0.8" fill="#64748B" />
          <rect x="59" y="26.5" width="15" height="9" rx="1.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
          <rect x="65" y="28.5" width="7" height="5" rx="0.6" fill="#2563EB" />
          <rect x="59" y="38" width="15" height="9" rx="1.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
          <rect x="65" y="40" width="7" height="5" rx="0.6" fill="#0F172A" />
        </svg>
      );

    case 'arduino-uno':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Iconic Arduino Teal PCB with notched right edge */}
          <path
            d="M11 7H69L73 11V45L69 49H11C9.3 49 8 47.7 8 46V10C8 8.3 9.3 7 11 7Z"
            fill="#00979D"
            stroke="#005F63"
            strokeWidth="1.8"
          />
          {/* Silver Square USB-B Connector (Top-Left) */}
          <rect x="3" y="11" width="16" height="13" rx="1.8" fill="#E2E8F0" stroke="#475569" strokeWidth="1.4" />
          <rect x="6" y="14" width="9" height="7" rx="1" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
          {/* Black Barrel DC Power Jack (Bottom-Left) */}
          <rect x="3" y="34" width="15" height="11" rx="1.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.3" />
          <rect x="5.5" y="37" width="8" height="5" rx="0.8" fill="#334155" />
          {/* Top Digital Pin Header Strip */}
          <rect x="24" y="9.5" width="40" height="5.5" rx="1" fill="#0F172A" />
          {Array.from({ length: 11 }).map((_, i) => (
            <rect key={i} x={26.2 + i * 3.4} y="11.2" width="1.6" height="2" fill="#94A3B8" />
          ))}
          {/* Bottom Power & Analog Pin Header Strip */}
          <rect x="29" y="41.5" width="35" height="5.5" rx="1" fill="#0F172A" />
          {Array.from({ length: 9 }).map((_, i) => (
            <rect key={i} x={31.2 + i * 3.6} y="43.2" width="1.6" height="2" fill="#94A3B8" />
          ))}
          {/* Long DIP ATmega328P Microcontroller Chip */}
          <rect x="34" y="29" width="28" height="9" rx="1.2" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          {Array.from({ length: 9 }).map((_, i) => (
            <React.Fragment key={i}>
              <rect x={36 + i * 2.8} y="27.2" width="1.2" height="1.8" fill="#CBD5E1" />
              <rect x={36 + i * 2.8} y="38" width="1.2" height="1.8" fill="#CBD5E1" />
            </React.Fragment>
          ))}
          {/* Reset Button & Crystal */}
          <rect x="22" y="18" width="5.5" height="5.5" rx="1" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.9" />
          <circle cx="24.75" cy="20.75" r="1.5" fill="#EF4444" />
          <rect x="24" y="29.5" width="6.5" height="3.2" rx="1.6" fill="#E2E8F0" stroke="#64748B" strokeWidth="0.8" />
          {/* UNO Silkscreen & TX/RX LEDs */}
          <text x="48" y="23.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="800" fontFamily="monospace">
            UNO
          </text>
          <circle cx="64.5" cy="20" r="1.5" fill="#FACC15" />
          <circle cx="64.5" cy="24.5" r="1.5" fill="#4ADE80" />
        </svg>
      );

    case 'arduino-nano':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Compact Slim Elongated Nano PCB */}
          <rect x="10" y="13" width="62" height="30" rx="3" fill="#0284C7" stroke="#075985" strokeWidth="1.8" />
          {/* Top & Bottom Row of Silver Male Header Pins */}
          {Array.from({ length: 13 }).map((_, i) => (
            <React.Fragment key={i}>
              <circle cx={16 + i * 4.2} cy="16.8" r="1.5" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.7" />
              <circle cx={16 + i * 4.2} cy="39.2" r="1.5" fill="#F8FAFC" stroke="#64748B" strokeWidth="0.7" />
            </React.Fragment>
          ))}
          {/* Left Metallic Mini-USB Connector */}
          <rect x="4" y="21.5" width="11" height="13" rx="1.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
          <rect x="6" y="24" width="6" height="8" rx="0.8" fill="#94A3B8" />
          {/* Iconic 45-deg Rotated ATmega328 TQFP Chip */}
          <g transform="translate(39, 28) rotate(45)">
            <rect x="-6.5" y="-6.5" width="13" height="13" rx="1.2" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
            <circle cx="-3" cy="-3" r="1" fill="#64748B" />
          </g>
          {/* Reset Tactile Button */}
          <rect x="52" y="24.5" width="6" height="7" rx="1" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
          <circle cx="55" cy="28" r="1.8" fill="#FFFFFF" />
          {/* Right 2x3 ICSP Pin Cluster */}
          {[63, 66.5].map((x) =>
            [24, 28, 32].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#FACC15" />
            )),
          )}
          {/* Status LEDs */}
          <circle cx="22" cy="25" r="1.3" fill="#4ADE80" />
          <circle cx="22" cy="31" r="1.3" fill="#F97316" />
        </svg>
      );

    case 'arduino-mega':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Long Wide Arduino Mega 2560 PCB */}
          <rect x="6" y="7" width="70" height="42" rx="3.5" fill="#00878F" stroke="#00565B" strokeWidth="1.8" />
          {/* Silver USB-B & Black Barrel Jack */}
          <rect x="2" y="11" width="13" height="11" rx="1.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.3" />
          <rect x="2" y="34" width="12" height="10" rx="1.4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
          {/* Extended Top & Bottom Header Strips */}
          <rect x="19" y="9.5" width="44" height="5" rx="1" fill="#0F172A" />
          {Array.from({ length: 13 }).map((_, i) => (
            <rect key={i} x={21 + i * 3.2} y="11.2" width="1.5" height="1.6" fill="#94A3B8" />
          ))}
          <rect x="22" y="41.5" width="41" height="5" rx="1" fill="#0F172A" />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x={24 + i * 3.2} y="43.2" width="1.5" height="1.6" fill="#94A3B8" />
          ))}
          {/* Iconic Right Vertical 2x18 Expansion Pin Header Bank */}
          <rect x="66" y="11" width="7.5" height="34" rx="1.2" fill="#0F172A" />
          {Array.from({ length: 10 }).map((_, i) => (
            <React.Fragment key={i}>
              <rect x="67.5" y={13 + i * 3.1} width="1.6" height="1.6" fill="#CBD5E1" />
              <rect x="70.5" y={13 + i * 3.1} width="1.6" height="1.6" fill="#CBD5E1" />
            </React.Fragment>
          ))}
          {/* Square ATmega2560 QFP Chip */}
          <rect x="36" y="20" width="16" height="16" rx="1.6" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
          <text x="44" y="29.5" textAnchor="middle" fill="#E2E8F0" fontSize="4.6" fontWeight="700" fontFamily="monospace">
            2560
          </text>
          {/* MEGA label & Reset Button */}
          <text x="25" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="5.4" fontWeight="800" fontFamily="monospace">
            MEGA
          </text>
          <circle cx="24" cy="33.5" r="2.2" fill="#FFFFFF" stroke="#475569" strokeWidth="0.9" />
          <circle cx="24" cy="33.5" r="1" fill="#EF4444" />
        </svg>
      );

    case 'rpi-pico':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Compact Emerald-Green Pico PCB */}
          <rect x="9" y="13" width="64" height="30" rx="3" fill="#15803D" stroke="#14532D" strokeWidth="1.8" />
          {/* Top & Bottom Gold Castellated Edge Pads */}
          {Array.from({ length: 14 }).map((_, i) => (
            <React.Fragment key={i}>
              <rect x={14 + i * 4} y="12.2" width="2.2" height="3.8" rx="0.8" fill="#FACC15" />
              <rect x={14 + i * 4} y="40" width="2.2" height="3.8" rx="0.8" fill="#FACC15" />
            </React.Fragment>
          ))}
          {/* Left Micro-USB Connector */}
          <rect x="5" y="22.5" width="9" height="11" rx="1.4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
          {/* White Oval BOOTSEL Button */}
          <rect x="20" y="23.5" width="8.5" height="9" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
          <ellipse cx="24.25" cy="28" rx="2.6" ry="2.2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="0.8" />
          {/* Central Black RP2040 Chip */}
          <rect x="35" y="20.5" width="15" height="15" rx="1.8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.1" />
          <text x="42.5" y="29.5" textAnchor="middle" fill="#E2E8F0" fontSize="4.6" fontWeight="700" fontFamily="monospace">
            RP2040
          </text>
          {/* Raspberry Silkscreen Accent & SWD Debug Pins */}
          <circle cx="58" cy="28" r="3" fill="#4ADE80" fillOpacity="0.35" stroke="#86EFAC" strokeWidth="1" />
          {[65, 68].map((x) => (
            <circle key={x} cx={x} cy="28" r="1.2" fill="#FACC15" />
          ))}
          <circle cx="17" cy="21" r="1.3" fill="#4ADE80" />
        </svg>
      );

    case 'esp32-mcu':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {Array.from({ length: 8 }).map((_, i) => (
            <React.Fragment key={i}>
              <rect x="12" y={10 + i * 4.8} width="8" height="2.4" rx="0.8" fill="#EAB308" />
              <rect x="60" y={10 + i * 4.8} width="8" height="2.4" rx="0.8" fill="#EAB308" />
            </React.Fragment>
          ))}
          <rect x="19" y="4" width="42" height="48" rx="3.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.6" />
          <path
            d="M25 13V8.5H29.5V12.5H34V8.5H38.5V12.5H43V8.5H47.5V12.5H52V8.5H55V13"
            stroke="#F59E0B"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="24" y="16" width="32" height="24" rx="2.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.4" />
          <rect x="27" y="19" width="26" height="18" rx="1.5" fill="#E2E8F0" />
          <path d="M36 27.5a5.5 5.5 0 0 1 8 0" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M38 30a3 3 0 0 1 4 0" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="40" cy="32.5" r="1.2" fill="#0F172A" />
          <text x="40" y="24.2" textAnchor="middle" fill="#334155" fontSize="5.2" fontWeight="700" fontFamily="monospace">
            ESP32
          </text>
          <circle cx="27" cy="45" r="1.8" fill="#38BDF8" />
          <circle cx="53" cy="45" r="1.8" fill="#EF4444" />
          <rect x="34" y="46.5" width="12" height="6.5" rx="1.5" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
        </svg>
      );

    case 'stm32':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Classic Deep Blue Pill STM32 PCB */}
          <rect x="9" y="11" width="64" height="34" rx="3" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.8" />
          {/* Top & Bottom Gold Header Pins */}
          {Array.from({ length: 13 }).map((_, i) => (
            <React.Fragment key={i}>
              <circle cx={15 + i * 4.3} cy="14.5" r="1.35" fill="#FACC15" stroke="#854D0E" strokeWidth="0.6" />
              <circle cx={15 + i * 4.3} cy="41.5" r="1.35" fill="#FACC15" stroke="#854D0E" strokeWidth="0.6" />
            </React.Fragment>
          ))}
          {/* Micro-USB Port */}
          <rect x="4" y="22" width="10" height="12" rx="1.4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
          {/* Diamond Rotated ARM Cortex-M QFP Chip */}
          <g transform="translate(40, 28) rotate(45)">
            <rect x="-8" y="-8" width="16" height="16" rx="1.4" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.1" />
          </g>
          <text x="40" y="29.6" textAnchor="middle" fill="#E2E8F0" fontSize="4.7" fontWeight="700" fontFamily="monospace">
            STM32
          </text>
          {/* Signature Yellow BOOT0/BOOT1 Jumper Blocks */}
          <rect x="55" y="21" width="8" height="5" rx="1" fill="#FACC15" stroke="#A16207" strokeWidth="0.9" />
          <rect x="55" y="29.5" width="8" height="5" rx="1" fill="#FACC15" stroke="#A16207" strokeWidth="0.9" />
          {/* Reset Switch & Crystal */}
          <rect x="19" y="24.5" width="6" height="7" rx="1" fill="#E2E8F0" stroke="#475569" strokeWidth="0.9" />
          <circle cx="22" cy="28" r="1.6" fill="#1E293B" />
          <circle cx="67" cy="28" r="1.6" fill="#EF4444" />
        </svg>
      );

    /* =========================
       2. 브레드보드 & 배선/제어
    ========================= */
    case 'breadboard':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Crisp White/Ivory Breadboard Plastic Body */}
          <rect x="5" y="6" width="70" height="44" rx="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.8" />
          {/* Top Red (+) & Blue (-) Power Rail Lines */}
          <line x1="10" y1="10.5" x2="70" y2="10.5" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="10" y1="15.5" x2="70" y2="15.5" stroke="#2563EB" strokeWidth="1.4" strokeLinecap="round" />
          {/* Bottom Red (+) & Blue (-) Power Rail Lines */}
          <line x1="10" y1="40.5" x2="70" y2="40.5" stroke="#EF4444" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="10" y1="45.5" x2="70" y2="45.5" stroke="#2563EB" strokeWidth="1.4" strokeLinecap="round" />
          {/* Center DIP Valley Channel */}
          <rect x="8" y="26.5" width="64" height="3" rx="1" fill="#E2E8F0" />
          {/* Dense Socket Hole Grid (Upper & Lower Tie-Point Banks) */}
          {Array.from({ length: 13 }).map((_, col) => (
            <React.Fragment key={col}>
              <rect x={11.5 + col * 4.5} y="12.2" width="1.6" height="1.6" rx="0.3" fill="#64748B" />
              <rect x={11.5 + col * 4.5} y="19" width="1.6" height="1.6" rx="0.3" fill="#475569" />
              <rect x={11.5 + col * 4.5} y="22.8" width="1.6" height="1.6" rx="0.3" fill="#475569" />
              <rect x={11.5 + col * 4.5} y="31.5" width="1.6" height="1.6" rx="0.3" fill="#475569" />
              <rect x={11.5 + col * 4.5} y="35.3" width="1.6" height="1.6" rx="0.3" fill="#475569" />
              <rect x={11.5 + col * 4.5} y="42.2" width="1.6" height="1.6" rx="0.3" fill="#64748B" />
            </React.Fragment>
          ))}
          {/* Colorful Jumper Wires Arching Across Breadboard Holes */}
          <path d="M21 19.5 C21 11, 39 11, 39 23.2" stroke="#EF4444" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <circle cx="21" cy="19.5" r="1.4" fill="#B91C1C" />
          <circle cx="39" cy="23.2" r="1.4" fill="#B91C1C" />
          <path d="M48 23.2 C48 31, 61.5 31, 61.5 35.8" stroke="#10B981" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="23.2" r="1.4" fill="#047857" />
          <circle cx="61.5" cy="35.8" r="1.4" fill="#047857" />
          <path d="M16.5 35.8 C16.5 41, 30 41, 30 32" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="16.5" cy="35.8" r="1.3" fill="#B45309" />
          <circle cx="30" cy="32" r="1.3" fill="#B45309" />
        </svg>
      );

    case 'gpio-breakout':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Dark Slate Breakout Shield PCB */}
          <rect x="7" y="7" width="66" height="42" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          {/* Top & Bottom Green Screw Terminal Blocks */}
          <rect x="11" y="9.5" width="58" height="8" rx="1.5" fill="#16A34A" stroke="#14532D" strokeWidth="1.1" />
          <rect x="11" y="38.5" width="58" height="8" rx="1.5" fill="#16A34A" stroke="#14532D" strokeWidth="1.1" />
          {Array.from({ length: 8 }).map((_, i) => (
            <React.Fragment key={i}>
              <circle cx={15.5 + i * 7} cy="13.5" r="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
              <line x1={14.2 + i * 7} y1="13.5" x2={16.8 + i * 7} y2="13.5" stroke="#475569" strokeWidth="0.9" />
              <circle cx={15.5 + i * 7} cy="42.5" r="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
              <line x1={14.2 + i * 7} y1="42.5" x2={16.8 + i * 7} y2="42.5" stroke="#475569" strokeWidth="0.9" />
            </React.Fragment>
          ))}
          {/* Central 40-Pin IDC Box Header */}
          <rect x="18" y="22" width="44" height="12" rx="1.8" fill="#0F172A" stroke="#64748B" strokeWidth="1.3" />
          {Array.from({ length: 11 }).map((_, i) => (
            <React.Fragment key={i}>
              <circle cx={22 + i * 3.6} cy="25.8" r="1" fill="#FACC15" />
              <circle cx={22 + i * 3.6} cy="30.2" r="1" fill="#FACC15" />
            </React.Fragment>
          ))}
          {/* Pin Group Color Dots */}
          <circle cx="12.5" cy="25.5" r="1.6" fill="#EF4444" />
          <circle cx="12.5" cy="30.5" r="1.6" fill="#38BDF8" />
          <circle cx="67.5" cy="25.5" r="1.6" fill="#4ADE80" />
          <circle cx="67.5" cy="30.5" r="1.6" fill="#FACC15" />
        </svg>
      );

    case 'motor-driver-l298n':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Iconic Red L298N PCB */}
          <rect x="13" y="6" width="54" height="44" rx="4" fill="#DC2626" stroke="#991B1B" strokeWidth="1.8" />
          {/* Mounting Holes */}
          <circle cx="17.5" cy="10.5" r="1.8" fill="#FEF08A" />
          <circle cx="62.5" cy="10.5" r="1.8" fill="#FEF08A" />
          <circle cx="17.5" cy="45.5" r="1.8" fill="#FEF08A" />
          <circle cx="62.5" cy="45.5" r="1.8" fill="#FEF08A" />
          {/* Large Black Finned Aluminum Heatsink */}
          <rect x="27" y="9" width="26" height="20" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          {[31, 35.5, 40, 44.5, 49].map((x) => (
            <line key={x} x1={x} y1="10.5" x2={x} y2="27.5" stroke="#475569" strokeWidth="1.5" />
          ))}
          {/* Left Blue Screw Terminal (OUT1/OUT2) */}
          <rect x="14.5" y="18" width="9" height="17" rx="1.4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.1" />
          <circle cx="19" cy="22.8" r="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
          <circle cx="19" cy="30.2" r="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
          {/* Right Blue Screw Terminal (OUT3/OUT4) */}
          <rect x="56.5" y="18" width="9" height="17" rx="1.4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.1" />
          <circle cx="61" cy="22.8" r="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
          <circle cx="61" cy="30.2" r="2.2" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
          {/* Bottom Power Screw Terminal (12V/GND/5V) */}
          <rect x="22" y="38.5" width="19" height="9" rx="1.4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.1" />
          <circle cx="26" cy="43" r="1.9" fill="#E2E8F0" />
          <circle cx="31.5" cy="43" r="1.9" fill="#E2E8F0" />
          <circle cx="37" cy="43" r="1.9" fill="#E2E8F0" />
          {/* Logic Input Pins IN1-IN4 */}
          <rect x="44" y="40" width="15" height="6" rx="1" fill="#0F172A" />
          {[46.5, 49.5, 52.5, 55.5].map((x) => (
            <circle key={x} cx={x} cy="43" r="1" fill="#FACC15" />
          ))}
        </svg>
      );

    case 'relay-4ch':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Base PCB */}
          <rect x="5" y="7" width="70" height="42" rx="4" fill="#1E3A8A" stroke="#172554" strokeWidth="1.8" />
          {/* 4 Signature Bright Blue Relay Cube Blocks */}
          {[9, 25, 41, 57].map((x, idx) => (
            <React.Fragment key={idx}>
              <rect x={x} y="15" width="14" height="19" rx="2" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.3" />
              <rect x={x + 2.5} y="18" width="9" height="4" rx="0.8" fill="#BAE6FD" fillOpacity="0.6" />
              <line x1={x + 3} y1="26" x2={x + 11} y2="26" stroke="#E0F2FE" strokeWidth="1" />
              {/* Indicator LED above each relay */}
              <circle cx={x + 7} cy="11.5" r="1.6" fill={idx % 2 === 0 ? '#EF4444' : '#4ADE80'} />
            </React.Fragment>
          ))}
          {/* Bottom Green 3-Pin Output Screw Terminals */}
          <rect x="9" y="37" width="62" height="9" rx="1.5" fill="#16A34A" stroke="#14532D" strokeWidth="1.1" />
          {Array.from({ length: 8 }).map((_, i) => (
            <circle key={i} cx={13.5 + i * 7.5} cy="41.5" r="2.1" fill="#E2E8F0" stroke="#475569" strokeWidth="0.8" />
          ))}
        </svg>
      );

    /* =========================
       3. 센서
    ========================= */
    case 'sensor-camera':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="27" y="41" width="26" height="12" rx="1.5" fill="#FDE68A" stroke="#D97706" strokeWidth="1.2" />
          <path d="M31 43v9M35 43v9M39 43v9M43 43v9M47 43v9" stroke="#F59E0B" strokeWidth="1" />
          <rect x="16" y="6" width="48" height="38" rx="5" fill="#0F172A" stroke="#334155" strokeWidth="1.6" />
          <circle cx="21.5" cy="11.5" r="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
          <circle cx="58.5" cy="11.5" r="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
          <circle cx="21.5" cy="38.5" r="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
          <circle cx="58.5" cy="38.5" r="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
          <circle cx="40" cy="25" r="14.5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.6" />
          <circle cx="40" cy="25" r="10.5" fill="#0F172A" stroke="#475569" strokeWidth="1.4" />
          <circle cx="40" cy="25" r="6.8" fill="#0369A1" />
          <circle cx="40" cy="25" r="3.4" fill="#082F49" />
          <circle cx="37.2" cy="22.2" r="2.1" fill="#BAE6FD" fillOpacity="0.9" />
          <circle cx="43.5" cy="27.8" r="1" fill="#7DD3FC" fillOpacity="0.8" />
          <circle cx="54" cy="17" r="1.8" fill="#EF4444" />
        </svg>
      );

    case 'sensor-ultrasonic':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {[32, 37.3, 42.6, 48].map((x, idx) => (
            <rect key={idx} x={x - 1} y="43" width="2.2" height="9" rx="0.8" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.7" />
          ))}
          <rect x="6" y="10" width="68" height="34" rx="4" fill="#0284C7" stroke="#075985" strokeWidth="1.8" />
          <rect x="33" y="13" width="14" height="5" rx="2.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          <circle cx="22" cy="27" r="12.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.6" />
          <circle cx="22" cy="27" r="9" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
          <circle cx="22" cy="27" r="4" fill="#334155" />
          <path d="M15 27h14M22 20v14" stroke="#CBD5E1" strokeWidth="0.8" strokeOpacity="0.7" />
          <circle cx="58" cy="27" r="12.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.6" />
          <circle cx="58" cy="27" r="9" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
          <circle cx="58" cy="27" r="4" fill="#334155" />
          <path d="M51 27h14M58 20v14" stroke="#CBD5E1" strokeWidth="0.8" strokeOpacity="0.7" />
          <path d="M37 31a4.5 4.5 0 0 1 6 0" stroke="#E0F2FE" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M35.5 34.5a7 7 0 0 1 9 0" stroke="#BAE6FD" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'sensor-dht':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {[28, 36, 44, 52].map((x, idx) => (
            <rect key={idx} x={x - 1.2} y="42" width="2.4" height="11" rx="0.8" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.8" />
          ))}
          <rect x="20" y="6" width="40" height="37" rx="4" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.8" />
          {[13, 19.5, 26, 32.5].map((y, row) => (
            <React.Fragment key={row}>
              <rect x="25" y={y} width="6.5" height="4" rx="1" fill="#0369A1" />
              <rect x="33.5" y={y} width="6.5" height="4" rx="1" fill="#0369A1" />
              <rect x="42" y={y} width="6.5" height="4" rx="1" fill="#0369A1" />
              <rect x="50.5" y={y} width="4.5" height="4" rx="1" fill="#0369A1" />
            </React.Fragment>
          ))}
          <path d="M24 9.5h32" stroke="#BAE6FD" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="62" cy="14" r="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.4" />
          <path d="M62 10.2c1.8 2.2 3 3.8 3 5.1a3 3 0 1 1-6 0c0-1.3 1.2-2.9 3-5.1Z" fill="#0EA5E9" />
        </svg>
      );

    case 'sensor-pir':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* 3 Header Pins */}
          {[34, 40, 46].map((x) => (
            <rect key={x} x={x - 1} y="44" width="2.1" height="8" rx="0.7" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.7" />
          ))}
          {/* Green PIR PCB */}
          <rect x="17" y="8" width="46" height="37" rx="4" fill="#16A34A" stroke="#14532D" strokeWidth="1.7" />
          {/* Two Orange Sensitivity Trimpots */}
          <rect x="19.5" y="34" width="6.5" height="6.5" rx="1" fill="#F97316" stroke="#C2410C" strokeWidth="0.9" />
          <path d="M22.75 35.5v3.5M21 37.25h3.5" stroke="#FFEDD5" strokeWidth="0.9" />
          <rect x="54" y="34" width="6.5" height="6.5" rx="1" fill="#F97316" stroke="#C2410C" strokeWidth="0.9" />
          <path d="M57.25 35.5v3.5M55.5 37.25h3.5" stroke="#FFEDD5" strokeWidth="0.9" />
          {/* Iconic White Geodesic Fresnel Dome Lens */}
          <circle cx="40" cy="25" r="15.5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.6" />
          <circle cx="40" cy="25" r="10.5" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
          <circle cx="40" cy="25" r="5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          {/* Geodesic Facet Spokes */}
          <path
            d="M40 9.5V40.5M24.5 25H55.5M29 14L51 36M51 14L29 36"
            stroke="#CBD5E1"
            strokeWidth="0.9"
          />
        </svg>
      );

    case 'sensor-ldr':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* 3 Right Pins */}
          {[22, 28, 34].map((y) => (
            <rect key={y} x="62" y={y - 1} width="9" height="2.2" rx="0.7" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.7" />
          ))}
          {/* Blue Sensor Module PCB */}
          <rect x="20" y="11" width="44" height="34" rx="4" fill="#0284C7" stroke="#075985" strokeWidth="1.7" />
          {/* Blue Calibration Potentiometer */}
          <rect x="44" y="21" width="13" height="13" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
          <circle cx="50.5" cy="27.5" r="4.2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
          <path d="M50.5 25v5M48 27.5h5" stroke="#0369A1" strokeWidth="1.1" />
          {/* Iconic Orange CdS Photoresistor Head Protruding Left */}
          <line x1="16" y1="24" x2="22" y2="24" stroke="#CBD5E1" strokeWidth="2" />
          <line x1="16" y1="32" x2="22" y2="32" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="15" cy="28" r="10.5" fill="#FDBA74" stroke="#C2410C" strokeWidth="1.6" />
          {/* Serpentine Zig-Zag Photoresistive Track */}
          <path
            d="M9 24.5H20L9.5 28H20.5L9 31.5H19.5"
            stroke="#DC2626"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Sun Rays */}
          <path d="M15 11v3M7 14l2 2M23 14l-2 2" stroke="#F59E0B" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="33" cy="20" r="1.8" fill="#4ADE80" />
        </svg>
      );

    case 'sensor-mpu6050':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* 8 Bottom Gold Pins */}
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={19 + i * 5.8} y="42" width="2.2" height="9" rx="0.7" fill="#FACC15" stroke="#A16207" strokeWidth="0.6" />
          ))}
          {/* Royal-Blue GY-521 Breakout PCB */}
          <rect x="13" y="8" width="54" height="35" rx="4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.8" />
          {/* Mounting Holes */}
          <circle cx="18.5" cy="13.5" r="2.2" fill="#F8FAFC" stroke="#1E40AF" strokeWidth="1" />
          <circle cx="61.5" cy="13.5" r="2.2" fill="#F8FAFC" stroke="#1E40AF" strokeWidth="1" />
          {/* Central Tiny MEMS QFN Chip */}
          <rect x="34" y="19" width="12" height="12" rx="1.5" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.1" />
          <circle cx="37.5" cy="22.5" r="1" fill="#64748B" />
          {/* X / Y / Z 3-Axis Silkscreen Arrows */}
          <path d="M51 31H61M58.5 28.5L61 31L58.5 33.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M51 31V20M48.5 22.5L51 20L53.5 22.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="51" cy="31" r="1.5" fill="#FACC15" />
          <text x="61.5" y="27" fill="#E0F2FE" fontSize="5.2" fontWeight="700" fontFamily="monospace">X</text>
          <text x="53.5" y="20" fill="#E0F2FE" fontSize="5.2" fontWeight="700" fontFamily="monospace">Y</text>
          {/* Power LED */}
          <circle cx="22" cy="28" r="1.8" fill="#4ADE80" />
        </svg>
      );

    case 'sensor-gas-water':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Red Sensor PCB */}
          <rect x="8" y="10" width="64" height="36" rx="4" fill="#DC2626" stroke="#991B1B" strokeWidth="1.8" />
          {/* Left: Metallic Mesh MQ Gas Sensor Cylinder */}
          <circle cx="26" cy="28" r="12.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.6" />
          <circle cx="26" cy="28" r="9" fill="#94A3B8" stroke="#475569" strokeWidth="1" />
          <path d="M19 25h14M19 28h14M19 31h14M23 21v14M26 21v14M29 21v14" stroke="#E2E8F0" strokeWidth="0.8" />
          {/* Right: Gold Parallel Water-Level Sensing Bars */}
          <rect x="44" y="15" width="23" height="26" rx="2.5" fill="#991B1B" />
          {[47.5, 51.5, 55.5, 59.5, 63.5].map((x) => (
            <rect key={x} x={x} y="17.5" width="2" height="21" rx="0.8" fill="#FACC15" />
          ))}
          {/* Water Droplet Accent */}
          <circle cx="64" cy="14" r="6.5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.3" />
          <path d="M64 10.5c1.7 2 2.8 3.5 2.8 4.7a2.8 2.8 0 1 1-5.6 0c0-1.2 1.1-2.7 2.8-4.7Z" fill="#0EA5E9" />
        </svg>
      );

    /* =========================
       4. 액추에이터 & 디스플레이
    ========================= */
    case 'actuator-servo-sg90':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* 3-Wire Servo Cable (Brown / Red / Orange) */}
          <path d="M5 42C12 42 15 39 20 39" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 45C12 45 15 42 20 42" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 48C12 48 15 45 20 45" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
          {/* Mounting Tabs (Blue Ears) */}
          <rect x="13" y="21" width="52" height="4.5" rx="1.5" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.2" />
          {/* Translucent Blue SG90 Body */}
          <rect x="20" y="15" width="38" height="34" rx="3" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.7" />
          <rect x="24" y="28" width="30" height="16" rx="1.8" fill="#3B82F6" fillOpacity="0.65" />
          <text x="39" y="38.2" textAnchor="middle" fill="#EFF6FF" fontSize="6.5" fontWeight="800" fontFamily="monospace">
            SG90
          </text>
          {/* Top Gear Boss */}
          <rect x="24" y="9" width="16" height="7" rx="2" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.3" />
          {/* Signature White Servo Horn Arm */}
          <path
            d="M32 7H62C64.2 7 66 8.8 66 11C66 13.2 64.2 15 62 15H32C29.2 15 27 13.2 27 11C27 8.8 29.2 7 32 7Z"
            fill="#FFFFFF"
            stroke="#64748B"
            strokeWidth="1.4"
          />
          <circle cx="32" cy="11" r="2.2" fill="#CBD5E1" stroke="#475569" strokeWidth="1" />
          {[42, 48, 54, 60].map((x) => (
            <circle key={x} cx={x} cy="11" r="1" fill="#64748B" />
          ))}
        </svg>
      );

    case 'actuator-motor':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path d="M6 23h10" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 33h10" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="15" y="13" width="32" height="30" rx="4" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" />
          <rect x="19" y="17" width="24" height="6" rx="1.5" fill="#FDE68A" fillOpacity="0.65" />
          <rect x="19" y="27" width="24" height="12" rx="1.5" fill="#D97706" fillOpacity="0.45" />
          <rect x="47" y="23" width="7" height="10" rx="1" fill="#94A3B8" stroke="#475569" strokeWidth="1.3" />
          <g transform="translate(61, 28)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <rect
                key={deg}
                x="-2.5"
                y="-15"
                width="5"
                height="5"
                rx="1"
                fill="#475569"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="11.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="4.8" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'display-oled':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* 4 Top I2C Pins */}
          {[31, 37, 43, 49].map((x) => (
            <rect key={x} x={x - 1} y="3" width="2.2" height="7" rx="0.7" fill="#FACC15" stroke="#A16207" strokeWidth="0.6" />
          ))}
          {/* Blue OLED Carrier PCB */}
          <rect x="10" y="9" width="60" height="41" rx="4" fill="#1E40AF" stroke="#1E3A8A" strokeWidth="1.8" />
          {/* Mounting Holes */}
          <circle cx="14.5" cy="13.5" r="1.8" fill="#F8FAFC" />
          <circle cx="65.5" cy="13.5" r="1.8" fill="#F8FAFC" />
          <circle cx="14.5" cy="45.5" r="1.8" fill="#F8FAFC" />
          <circle cx="65.5" cy="45.5" r="1.8" fill="#F8FAFC" />
          {/* Crisp Black OLED Screen */}
          <rect x="16" y="15" width="48" height="29" rx="2.5" fill="#020617" stroke="#475569" strokeWidth="1.2" />
          {/* Signature Yellow Top Band Text */}
          <text x="40" y="22.5" textAnchor="middle" fill="#FACC15" fontSize="5.4" fontWeight="700" fontFamily="monospace">
            24.8°C  OK
          </text>
          {/* Glowing Cyan Waveform & Status Bars */}
          <path
            d="M21 35L27 30L33 34L39 27L46 33L52 28L59 31"
            stroke="#38BDF8"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="21" y="38.5" width="24" height="2.2" rx="1" fill="#0EA5E9" />
          <rect x="48" y="38.5" width="11" height="2.2" rx="1" fill="#334155" />
        </svg>
      );

    case 'actuator-led':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path
            d="M40 3v4M22 10l3 3M58 10l-3 3M16 24h4M60 24h4"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="40" cy="24" r="16" fill="#FEF3C7" />
          <path d="M35 39v12" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M45 39v14.5" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 34V23a12 12 0 1 1 24 0v11H28Z" fill="#F97316" stroke="#C2410C" strokeWidth="1.8" />
          <rect x="25" y="34" width="30" height="5" rx="2" fill="#EA580C" stroke="#9A3412" strokeWidth="1.4" />
          <path d="M35 34v-8l3-2v10M45 34v-9l-3 1.5V34" fill="#FED7AA" fillOpacity="0.7" />
          <path d="M33 17a7.5 7.5 0 0 1 6-3.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'actuator-buzzer':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Bottom Pins */}
          <path d="M34 43v9" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M46 43v9" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          {/* Black Piezo Buzzer Cylinder */}
          <circle cx="40" cy="28" r="16.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          <circle cx="40" cy="28" r="12.5" fill="#334155" stroke="#475569" strokeWidth="1" />
          {/* Central Acoustic Sound Hole */}
          <circle cx="40" cy="28" r="4.5" fill="#020617" stroke="#94A3B8" strokeWidth="1.2" />
          {/* Plus Polarity Mark */}
          <path d="M31 19.5h4M33 17.5v4" stroke="#F8FAFC" strokeWidth="1.4" strokeLinecap="round" />
          {/* Sound Wave Arcs Left & Right */}
          <path d="M61 21a10 10 0 0 1 0 14" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <path d="M66 17a15 15 0 0 1 0 22" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 21a10 10 0 0 0 0 14" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 17a15 15 0 0 0 0 22" stroke="#FBBF24" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    /* =========================
       5. 통신 & 전원
    ========================= */
    case 'net-mqtt':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <path d="M40 28L18 14M40 28L62 14M40 28L18 42M40 28L62 42" stroke="#A78BFA" strokeWidth="2.2" strokeDasharray="3 2" />
          <circle cx="16" cy="13" r="5" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.8" />
          <circle cx="64" cy="13" r="5" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.8" />
          <circle cx="16" cy="43" r="5" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.8" />
          <circle cx="64" cy="43" r="5" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.8" />
          <polygon points="40,12 54,20 54,36 40,44 26,36 26,20" fill="#7C3AED" stroke="#4C1D95" strokeWidth="1.8" />
          <circle cx="35.5" cy="31.5" r="2.1" fill="#FFFFFF" />
          <path d="M35.5 26a5.5 5.5 0 0 1 5.5 5.5" stroke="#DDD6FE" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M35.5 21.5a10 10 0 0 1 10 10" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'net-server':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="14" y="6" width="52" height="44" rx="5" fill="#312E81" stroke="#1E1B4B" strokeWidth="1.8" />
          {[11, 23, 35].map((y, idx) => (
            <React.Fragment key={idx}>
              <rect x="18.5" y={y} width="43" height="9.5" rx="2" fill="#4338CA" stroke="#818CF8" strokeWidth="1.1" />
              <circle cx="23.5" cy={y + 4.75} r="1.8" fill={idx === 0 ? '#34D399' : '#38BDF8'} />
              <circle cx="29" cy={y + 4.75} r="1.5" fill="#C7D2FE" />
              <rect x="44" y={y + 3.2} width="13" height="3" rx="1.2" fill="#1E1B4B" />
            </React.Fragment>
          ))}
        </svg>
      );

    case 'net-bluetooth':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* 4 Left Bent Header Pins (VCC, GND, TXD, RXD) */}
          {[19, 25, 31, 37].map((y) => (
            <rect key={y} x="7" y={y - 1.1} width="11" height="2.2" rx="0.8" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.7" />
          ))}
          {/* Blue Base Carrier Board */}
          <rect x="17" y="10" width="54" height="36" rx="4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.7" />
          {/* Green HC-06 Daughterboard */}
          <rect x="26" y="14" width="40" height="28" rx="2.5" fill="#16A34A" stroke="#14532D" strokeWidth="1.3" />
          {/* PCB Trace Antenna on Right Edge */}
          <path
            d="M57 18H62V22H58V26H62V30H58V34H62V38H57"
            stroke="#FACC15"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Vivid Bluetooth Rune Badge */}
          <circle cx="41" cy="28" r="9.5" fill="#1D4ED8" stroke="#BFDBFE" strokeWidth="1.4" />
          <path
            d="M38 23.5L44.5 30L41 33.5V22.5L44.5 26L38 32.5"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="16" r="1.6" fill="#EF4444" />
        </svg>
      );

    case 'power-battery':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          {/* Red (+) and Black (-) Power Output Leads */}
          <path d="M58 22H70C72 22 73 23 73 25V26" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M58 34H70C72 34 73 33 73 31V30" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          {/* DC Barrel Plug */}
          <rect x="69.5" y="25" width="7" height="6" rx="1.4" fill="#334155" stroke="#0F172A" strokeWidth="1.1" />
          {/* Battery Pack Casing */}
          <rect x="10" y="12" width="49" height="32" rx="5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          {/* Positive Terminal Nub */}
          <rect x="5" y="21" width="5" height="14" rx="1.5" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
          {/* Charge Level Bars */}
          <rect x="15" y="17.5" width="8" height="21" rx="1.8" fill="#10B981" />
          <rect x="25.5" y="17.5" width="8" height="21" rx="1.8" fill="#34D399" />
          <rect x="36" y="17.5" width="8" height="21" rx="1.8" fill="#6EE7B7" />
          {/* Lightning Bolt Symbol */}
          <path
            d="M51 17L45 28.5H50.5L48.5 39L55.5 26.5H50L51 17Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* + / - Silkscreen */}
          <text x="63" y="19" fill="#DC2626" fontSize="6.5" fontWeight="800">+</text>
          <text x="63.5" y="42" fill="#334155" fontSize="7" fontWeight="800">−</text>
        </svg>
      );

    case 'net-mobile':
      return (
        <svg viewBox="0 0 80 56" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
          <rect x="24" y="4" width="32" height="48" rx="6" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="27.5" y="9" width="25" height="37" rx="2.5" fill="#F8FAFC" />
          <rect x="35" y="6.2" width="10" height="1.6" rx="0.8" fill="#64748B" />
          <rect x="30.5" y="12.5" width="19" height="7" rx="1.5" fill="#EDE9FE" />
          <path d="M33 17l3.5-2.5 3.5 1.8 4-3 3 2.2" stroke="#7C3AED" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30.5" y="22.5" width="8.5" height="9" rx="1.5" fill="#DBEAFE" />
          <rect x="41" y="22.5" width="8.5" height="9" rx="1.5" fill="#D1FAE5" />
          <rect x="30.5" y="34" width="19" height="8.5" rx="1.5" fill="#F1F5F9" />
          <rect x="33" y="37" width="10" height="2.4" rx="1" fill="#7C3AED" />
          <rect x="36" y="48.2" width="8" height="1.5" rx="0.75" fill="#94A3B8" />
        </svg>
      );
  }
};
