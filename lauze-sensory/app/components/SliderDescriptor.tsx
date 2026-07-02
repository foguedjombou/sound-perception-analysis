'use client';

interface Props {
  leftLabel: string;
  rightLabel: string;
  value: number;
  touched: boolean;
  onChange: (v: number) => void;
}

export default function SliderDescriptor({ leftLabel, rightLabel, value, touched, onChange }: Props) {
  const fill = ((value / 10) * 100).toFixed(1) + '%';

  return (
    <div className="slider-descriptor">
      <span className="pole">{leftLabel}</span>

      <div className="slider-track-wrap">
        <input
          type="range"
          min="0"
          max="10"
          step="0.1"
          value={value}
          className={touched ? 'touched' : 'untouched'}
          style={touched ? ({ '--fill': fill } as React.CSSProperties) : undefined}
          onChange={e => onChange(parseFloat(e.target.value))}
        />
        <div className="center-mark" />
      </div>

      <span className="pole pole-right">{rightLabel}</span>

      <span className={`slider-value${touched ? '' : ' hidden'}`}>
        {touched ? value.toFixed(1) : ''}
      </span>
    </div>
  );
}
