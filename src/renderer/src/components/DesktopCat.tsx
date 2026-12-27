import React, { useEffect, useState } from 'react'
import { CatBehavior, CatColor } from '@shared/types'

interface Palette {
  body: string
  belly: string
  stripe: string
  outline: string
  innerEar: string
  nose: string
  eye: string
  eyePupil?: string
  mouth: string
  whisker: string
  cheek: string
  patch?: string
  muzzle: string
}

const CAT_PALETTES: Record<CatColor, Palette> = {
  ginger: {
    body: '#f59e42',
    belly: '#fde7c8',
    stripe: '#c46416',
    outline: '#9a4d11',
    innerEar: '#f7a8a8',
    nose: '#e67580',
    eye: '#262328',
    mouth: '#4a2511',
    whisker: 'rgba(255, 255, 255, 0.85)',
    cheek: '#f8969e',
    muzzle: '#fde9cc'
  },
  tuxedo: {
    body: '#2d3142',
    belly: '#f5f7fc',
    stripe: '#4a5068',
    outline: '#161923',
    innerEar: '#ef9db4',
    nose: '#f08ea8',
    eye: '#6ee7b7',
    eyePupil: '#111827',
    mouth: '#2c3040',
    whisker: 'rgba(241, 245, 249, 0.88)',
    cheek: '#f9a8d4',
    muzzle: '#f5f7fc'
  },
  calico: {
    body: '#fcf2e3',
    belly: '#ffffff',
    stripe: '#ea8a35',
    outline: '#b59272',
    innerEar: '#f5adb5',
    nose: '#e87e8e',
    eye: '#262328',
    mouth: '#5c4033',
    whisker: 'rgba(92, 64, 51, 0.72)',
    cheek: '#f89aa6',
    patch: '#3e3c4c',
    muzzle: '#ffffff'
  },
  black: {
    body: '#252837',
    belly: '#3a3f56',
    stripe: '#464d68',
    outline: '#12141e',
    innerEar: '#c98ca6',
    nose: '#e08298',
    eye: '#fbbf24',
    eyePupil: '#111218',
    mouth: '#f1f5f9',
    whisker: 'rgba(226, 232, 240, 0.86)',
    cheek: '#f472b6',
    muzzle: '#3e445e'
  },
  white: {
    body: '#f6f8fd',
    belly: '#e2e8f5',
    stripe: '#b8c4db',
    outline: '#8c99b3',
    innerEar: '#f5a9bc',
    nose: '#ee89a2',
    eye: '#38bdf8',
    eyePupil: '#0f172a',
    mouth: '#475569',
    whisker: 'rgba(71, 85, 105, 0.78)',
    cheek: '#f9a8d4',
    muzzle: '#ffffff'
  }
}

interface Props {
  color: CatColor
  behavior: CatBehavior
  facing: 'left' | 'right'
  size: number
  label?: string
}

export const DesktopCat: React.FC<Props> = ({ color, behavior, facing, size, label }) => {
  const [blinking, setBlinking] = useState(false)
  const palette = CAT_PALETTES[color] ?? CAT_PALETTES.ginger

  const isWalking = behavior === 'walking' || behavior === 'going_to_corner'
  const isAngry = behavior === 'angry'

  useEffect(() => {
    if (behavior === 'sleeping' || behavior === 'happy' || behavior === 'grooming' || isAngry) {
      setBlinking(false)
      return
    }
    let timeoutId: number | null = null
    let resetId: number | null = null

    const scheduleBlink = () => {
      const waitMs = 2400 + Math.random() * 3200
      timeoutId = window.setTimeout(() => {
        setBlinking(true)
        resetId = window.setTimeout(() => {
          setBlinking(false)
          scheduleBlink()
        }, 145)
      }, waitMs)
    }

    scheduleBlink()
    return () => {
      if (timeoutId) window.clearTimeout(timeoutId)
      if (resetId) window.clearTimeout(resetId)
    }
  }, [behavior, isAngry])

  const flip = facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)'
  const showClosedEyes = blinking || behavior === 'sleeping' || behavior === 'grooming'
  const showHappyEyes = behavior === 'happy'
  const catWidth = Math.round(Math.max(108, Math.min(180, size * 0.78)))
  const catHeight = Math.round(catWidth * 0.88)

  const renderNormalEyes = (lookClass = '') => (
    <g className={lookClass}>
      <circle cx="-10" cy="-2" r="5.2" fill={palette.eye} />
      {palette.eyePupil && <ellipse cx="-10" cy="-2" rx="2.4" ry="3.8" fill={palette.eyePupil} />}
      <circle cx="-8.3" cy="-3.6" r="1.7" fill="#ffffff" />

      <circle cx="10" cy="-2" r="5.2" fill={palette.eye} />
      {palette.eyePupil && <ellipse cx="10" cy="-2" rx="2.4" ry="3.8" fill={palette.eyePupil} />}
      <circle cx="11.7" cy="-3.6" r="1.7" fill="#ffffff" />
    </g>
  )

  return (
    <div
      className={`desktop-cat-wrap cat-state-${isWalking ? 'walking' : behavior}`}
      style={{ width: catWidth, height: catHeight }}
    >
      {/* Floating sleep Zzz */}
      {behavior === 'sleeping' && (
        <div className="cat-zzz" aria-hidden="true">
          <span>z</span>
          <span>Z</span>
          <span>z</span>
        </div>
      )}

      {/* Floating happy hearts */}
      {behavior === 'happy' && (
        <div className="cat-hearts" aria-hidden="true">
          <span>♥</span>
          <span>♥</span>
        </div>
      )}

      {/* Angry anime vein mark */}
      {isAngry && (
        <div className="cat-angry-mark" aria-hidden="true">
          💢
        </div>
      )}

      {/* Curious question mark */}
      {behavior === 'curious' && (
        <div className="cat-curious-mark" aria-hidden="true">
          ?
        </div>
      )}

      {label && <div className="cat-mood-chip">{label}</div>}

      <svg
        viewBox="0 0 160 140"
        width={catWidth}
        height={catHeight}
        style={{ transform: flip, transition: 'transform 0.22s ease', overflow: 'visible' }}
        className="desktop-cat-svg"
        role="img"
        aria-label={`Desktop cat (${behavior})`}
      >
        {/* Grounded desktop shadow */}
        <ellipse
          cx="80"
          cy="126"
          rx={behavior === 'sleeping' ? 50 : behavior === 'stretching' ? 52 : 40}
          ry="7.5"
          fill="rgba(0, 0, 0, 0.34)"
        />

        {behavior === 'sleeping' ? (
          <g className="cat-sleep-group">
            <path
              d="M 116 106 C 138 106, 138 124, 102 124 C 76 124, 62 123, 52 119"
              fill="none"
              stroke={palette.outline}
              strokeWidth="15"
              strokeLinecap="round"
            />
            <path
              d="M 116 106 C 138 106, 138 124, 102 124 C 76 124, 62 123, 52 119"
              fill="none"
              stroke={palette.body}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <ellipse cx="82" cy="103" rx="44" ry="23" fill={palette.body} stroke={palette.outline} strokeWidth="2" />
            <ellipse cx="84" cy="110" rx="28" ry="11" fill={palette.belly} opacity="0.65" />
            <path d="M 88 82 Q 92 92 88 99" stroke={palette.stripe} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 101 84 Q 104 94 100 101" stroke={palette.stripe} strokeWidth="4" fill="none" strokeLinecap="round" />
            {palette.patch && (
              <ellipse cx="105" cy="96" rx="11" ry="8.5" fill={palette.patch} />
            )}
            <g className="cat-head-sleep" transform="translate(46, 98)">
              <polygon points="-18,-14 -21,-32 -5,-22" fill={palette.body} stroke={palette.outline} strokeWidth="2" strokeLinejoin="round" />
              <polygon points="-16,-17 -18,-28 -8,-22" fill={palette.innerEar} />
              <polygon points="10,-22 20,-33 21,-13" fill={palette.body} stroke={palette.outline} strokeWidth="2" strokeLinejoin="round" />
              <polygon points="12,-22 18,-29 19,-16" fill={palette.innerEar} />
              <ellipse cx="2" cy="-6" rx="24" ry="19" fill={palette.body} stroke={palette.outline} strokeWidth="2" />
              <ellipse cx="3.5" cy="3" rx="10" ry="6.5" fill={palette.muzzle} />
              <path d="M -10 -5 Q -5 -1 0 -5" stroke={palette.eye} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M 7 -5 Q 12 -1 17 -5" stroke={palette.eye} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <ellipse cx="3.5" cy="1" rx="3" ry="2.2" fill={palette.nose} />
              <circle cx="-11" cy="1" r="3.5" fill={palette.cheek} opacity="0.45" />
              <circle cx="18" cy="1" r="3.5" fill={palette.cheek} opacity="0.45" />
            </g>
            <ellipse cx="52" cy="118" rx="10" ry="6" fill={palette.belly} stroke={palette.outline} strokeWidth="1.6" />
          </g>
        ) : behavior === 'stretching' ? (
          <g className="cat-stretch-group">
            <path
              className="cat-tail"
              d="M 116 74 C 132 54, 136 32, 122 26"
              fill="none"
              stroke={palette.outline}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              className="cat-tail"
              d="M 116 74 C 132 54, 136 32, 122 26"
              fill="none"
              stroke={palette.body}
              strokeWidth="11"
              strokeLinecap="round"
            />
            <rect x="104" y="88" width="12" height="35" rx="6" fill={palette.body} stroke={palette.outline} strokeWidth="1.8" />
            <ellipse cx="110" cy="123" rx="8" ry="5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.6" />
            <path
              d="M 46 106 Q 72 108 98 76 Q 112 68 122 86 Q 124 102 104 104 Q 76 118 46 118 Z"
              fill={palette.body}
              stroke={palette.outline}
              strokeWidth="2"
            />
            <path d="M 94 79 L 98 92" stroke={palette.stripe} strokeWidth="4" strokeLinecap="round" />
            <path d="M 105 76 L 109 88" stroke={palette.stripe} strokeWidth="4" strokeLinecap="round" />
            {palette.patch && <circle cx="108" cy="91" r="9.5" fill={palette.patch} />}
            <path d="M 52 110 L 22 121" stroke={palette.outline} strokeWidth="14" strokeLinecap="round" />
            <path d="M 52 110 L 22 121" stroke={palette.body} strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="20" cy="122" rx="7" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.6" />
            <g transform="translate(52, 92)">
              <polygon points="-14,-14 -14,-31 -1,-21" fill={palette.body} stroke={palette.outline} strokeWidth="2" strokeLinejoin="round" />
              <polygon points="-12,-17 -12,-27 -3,-20" fill={palette.innerEar} />
              <polygon points="8,-21 20,-31 19,-13" fill={palette.body} stroke={palette.outline} strokeWidth="2" strokeLinejoin="round" />
              <polygon points="10,-20 18,-27 17,-16" fill={palette.innerEar} />
              <ellipse cx="2" cy="-5" rx="22" ry="18" fill={palette.body} stroke={palette.outline} strokeWidth="2" />
              <path d="M -8 -5 Q -4 -9 0 -5" stroke={palette.eye} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M 6 -5 Q 10 -9 14 -5" stroke={palette.eye} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <ellipse cx="3" cy="1" rx="2.8" ry="2.2" fill={palette.nose} />
            </g>
          </g>
        ) : (
          <g className="cat-active-group">
            {/* Animated tail */}
            <g className="cat-tail-pivot" style={{ transformOrigin: '104px 96px' }}>
              <path
                className="cat-tail"
                d={
                  isAngry
                    ? 'M 102 96 C 128 84, 132 54, 124 30'
                    : isWalking || behavior === 'playing'
                      ? 'M 102 92 C 122 86, 134 62, 126 42'
                      : 'M 102 102 C 128 102, 136 74, 122 58'
                }
                fill="none"
                stroke={palette.outline}
                strokeWidth={isAngry ? '19' : '15'}
                strokeLinecap="round"
              />
              <path
                className="cat-tail"
                d={
                  isAngry
                    ? 'M 102 96 C 128 84, 132 54, 124 30'
                    : isWalking || behavior === 'playing'
                      ? 'M 102 92 C 122 86, 134 62, 126 42'
                      : 'M 102 102 C 128 102, 136 74, 122 58'
                }
                fill="none"
                stroke={palette.body}
                strokeWidth={isAngry ? '16' : '12'}
                strokeLinecap="round"
              />
              <path
                d={
                  isAngry
                    ? 'M 124 52 C 127 42, 126 36, 124 31'
                    : isWalking || behavior === 'playing'
                      ? 'M 122 60 C 127 53, 128 48, 126 43'
                      : 'M 127 72 C 128 66, 126 62, 122 58'
                }
                fill="none"
                stroke={palette.stripe}
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>

            {/* Back legs */}
            {isWalking ? (
              <g className="cat-legs-back">
                <g className="cat-leg-b1" style={{ transformOrigin: '96px 96px' }}>
                  <rect x="91" y="96" width="11" height="27" rx="5.5" fill={palette.body} stroke={palette.outline} strokeWidth="1.8" />
                  <ellipse cx="97" cy="123" rx="7" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                </g>
                <g className="cat-leg-b2" style={{ transformOrigin: '84px 96px' }}>
                  <rect x="79" y="96" width="11" height="27" rx="5.5" fill={palette.body} stroke={palette.outline} strokeWidth="1.8" opacity="0.94" />
                  <ellipse cx="85" cy="123" rx="7" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                </g>
              </g>
            ) : (
              <ellipse cx="96" cy="106" rx="18" ry="18" fill={palette.body} stroke={palette.outline} strokeWidth="2" />
            )}

            {/* Torso */}
            <g className="cat-torso">
              {isWalking ? (
                <ellipse cx="78" cy="90" rx="33" ry="19" fill={palette.body} stroke={palette.outline} strokeWidth="2" />
              ) : isAngry ? (
                <path
                  d="M 52 122 C 48 92, 62 66, 86 68 C 108 70, 114 96, 106 122 Z"
                  fill={palette.body}
                  stroke={palette.outline}
                  strokeWidth="2.2"
                />
              ) : (
                <path
                  d="M 54 122 C 50 96, 56 76, 78 74 C 100 76, 108 96, 104 122 Z"
                  fill={palette.body}
                  stroke={palette.outline}
                  strokeWidth="2"
                />
              )}

              {isWalking ? (
                <ellipse cx="72" cy="98" rx="18" ry="8.5" fill={palette.belly} opacity="0.85" />
              ) : (
                <ellipse cx="76" cy="102" rx="15" ry="17" fill={palette.belly} />
              )}

              <path d="M 96 86 L 105 89" stroke={palette.stripe} strokeWidth="3.5" strokeLinecap="round" />
              <path d="M 97 96 L 106 98" stroke={palette.stripe} strokeWidth="3.5" strokeLinecap="round" />
              {palette.patch && (
                <>
                  <ellipse cx="99" cy="95" rx="9" ry="11" fill={palette.patch} />
                  <circle cx="62" cy="88" r="6" fill={palette.stripe} />
                </>
              )}
            </g>

            {/* Front legs */}
            {isWalking ? (
              <g className="cat-legs-front">
                <g className="cat-leg-f1" style={{ transformOrigin: '62px 96px' }}>
                  <rect x="57" y="96" width="11" height="27" rx="5.5" fill={palette.body} stroke={palette.outline} strokeWidth="1.8" />
                  <ellipse cx="63" cy="123" rx="7" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                </g>
                <g className="cat-leg-f2" style={{ transformOrigin: '52px 96px' }}>
                  <rect x="47" y="96" width="11" height="27" rx="5.5" fill={palette.body} stroke={palette.outline} strokeWidth="1.8" opacity="0.94" />
                  <ellipse cx="53" cy="123" rx="7" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                </g>
              </g>
            ) : (
              <>
                <rect x="61" y="102" width="12" height="22" rx="6" fill={palette.belly} stroke={palette.outline} strokeWidth="1.6" />
                <ellipse cx="67" cy="124" rx="7.5" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                {behavior === 'grooming' ? (
                  <g className="cat-groom-paw" style={{ transformOrigin: '86px 104px' }}>
                    <path d="M 86 108 L 80 78" stroke={palette.outline} strokeWidth="14" strokeLinecap="round" />
                    <path d="M 86 108 L 80 78" stroke={palette.belly} strokeWidth="11" strokeLinecap="round" />
                    <ellipse cx="79" cy="76" rx="7" ry="5.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                  </g>
                ) : (
                  <>
                    <rect x="79" y="102" width="12" height="22" rx="6" fill={palette.belly} stroke={palette.outline} strokeWidth="1.6" />
                    <ellipse cx="85" cy="124" rx="7.5" ry="4.5" fill={palette.belly} stroke={palette.outline} strokeWidth="1.5" />
                  </>
                )}
              </>
            )}

            {/* Head */}
            <g
              className="cat-head"
              transform={isWalking ? 'translate(54, 62)' : 'translate(74, 56)'}
              style={{ transformOrigin: '0px 10px' }}
            >
              {/* Ears (flattened airplane ears when angry!) */}
              <g className="cat-ear-l" style={{ transformOrigin: '-16px -14px' }}>
                <polygon
                  points={isAngry ? '-25,-6 -34,-20 -7,-18' : '-24,-10 -24,-34 -5,-20'}
                  fill={palette.body}
                  stroke={palette.outline}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <polygon
                  points={isAngry ? '-22,-8 -29,-17 -10,-16' : '-21,-13 -21,-28 -9,-19'}
                  fill={palette.innerEar}
                />
              </g>
              <g className="cat-ear-r" style={{ transformOrigin: '16px -14px' }}>
                <polygon
                  points={isAngry ? '7,-18 34,-20 25,-6' : '5,-20 24,-34 24,-10'}
                  fill={palette.patch ?? palette.body}
                  stroke={palette.outline}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <polygon
                  points={isAngry ? '10,-16 29,-17 22,-8' : '9,-19 21,-28 21,-13'}
                  fill={palette.innerEar}
                />
              </g>

              {/* Head oval */}
              <ellipse cx="0" cy="0" rx="28" ry="23" fill={palette.body} stroke={palette.outline} strokeWidth="2" />

              {/* Forehead tabby stripes */}
              <path d="M -6 -19 L -4 -11" stroke={palette.stripe} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 0 -20 L 0 -10" stroke={palette.stripe} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 6 -19 L 4 -11" stroke={palette.stripe} strokeWidth="2.8" strokeLinecap="round" />

              {/* Calico accent patch strictly at upper-right temple (NEVER behind the eye) */}
              {palette.patch && (
                <path d="M 10 -20 Q 22 -18 26 -6 Q 18 -8 12 -14 Z" fill={palette.patch} />
              )}

              {/* Cheeks & muzzle */}
              <ellipse cx="0" cy="8.5" rx="13" ry="8" fill={palette.muzzle} />
              <circle cx="-16" cy="5" r="4.5" fill={palette.cheek} opacity={behavior === 'happy' ? 0.72 : 0.35} />
              <circle cx="16" cy="5" r="4.5" fill={palette.cheek} opacity={behavior === 'happy' ? 0.72 : 0.35} />

              {/* Eyes */}
              {isAngry ? (
                <>
                  <path d="M -16 -5 L -4 -1" stroke={palette.outline} strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M 16 -5 L 4 -1" stroke={palette.outline} strokeWidth="3.2" strokeLinecap="round" />
                  <ellipse cx="-10" cy="0" rx="4.2" ry="3.2" fill={palette.eye} />
                  <ellipse cx="10" cy="0" rx="4.2" ry="3.2" fill={palette.eye} />
                  <circle cx="-10" cy="0" r="1.4" fill="#ef4444" opacity="0.65" />
                  <circle cx="10" cy="0" r="1.4" fill="#ef4444" opacity="0.65" />
                </>
              ) : showHappyEyes ? (
                <>
                  <path d="M -16 -1 Q -10 -8 -4 -1" stroke={palette.eye} strokeWidth="2.8" fill="none" strokeLinecap="round" />
                  <path d="M 4 -1 Q 10 -8 16 -1" stroke={palette.eye} strokeWidth="2.8" fill="none" strokeLinecap="round" />
                </>
              ) : showClosedEyes ? (
                <>
                  <path d="M -16 -1 Q -10 2 -4 -1" stroke={palette.eye} strokeWidth="2.6" fill="none" strokeLinecap="round" />
                  <path d="M 4 -1 Q 10 2 16 -1" stroke={palette.eye} strokeWidth="2.6" fill="none" strokeLinecap="round" />
                </>
              ) : (
                renderNormalEyes(behavior === 'curious' ? 'cat-eyes-look' : '')
              )}

              {/* Nose & mouth */}
              <path d="M -3.2 4 L 3.2 4 L 0 7.5 Z" fill={palette.nose} />
              {isAngry ? (
                <path
                  d="M -6 11.5 Q 0 7.5 6 11.5"
                  stroke={palette.mouth}
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M -5 9 Q -2.5 12 0 8.5 Q 2.5 12 5 9"
                  stroke={palette.mouth}
                  strokeWidth="1.9"
                  fill="none"
                  strokeLinecap="round"
                />
              )}

              {/* Whiskers (palette-matched for contrast!) */}
              <g stroke={palette.whisker} strokeWidth="1.5" strokeLinecap="round">
                <line x1="-18" y1="4" x2="-31" y2="1" />
                <line x1="-18" y1="8" x2="-32" y2="9" />
                <line x1="18" y1="4" x2="31" y2="1" />
                <line x1="18" y1="8" x2="32" y2="9" />
              </g>
            </g>
          </g>
        )}
      </svg>
    </div>
  )
}
