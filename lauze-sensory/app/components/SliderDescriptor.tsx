'use client';

interface Props {
  label?: string;
  description?: string;
  leftLabel: string;
  rightLabel: string;
  value: number;
  touched: boolean;
  onChange: (v: number) => void;
}

export default function SliderDescriptor({
  label,
  description,
  leftLabel,
  rightLabel,
  value,
  touched,
  onChange,
}: Props) {
  const fill = (((value - 1) / 4) * 100).toFixed(1) + '%';

  const sliderRow = (
    <div className="slider-row">
      <span className="pole">{leftLabel}</span>
      <div className="slider-track-wrap">
        <input
          type="range"
          min="1"
          max="5"
          step="1"
          value={value}
          className={touched ? 'touched' : 'untouched'}
          style={touched ? ({ '--fill': fill } as React.CSSProperties) : undefined}
          onChange={e => onChange(parseInt(e.target.value, 10))}
        />
        <div className="center-mark" />
      </div>
      <span className="pole pole-right">{rightLabel}</span>
      <span className={`slider-value${touched ? '' : ' hidden'}`}>
        {touched ? value : ''}
      </span>
    </div>
  );

  if (label) {
    return (
      <div className="slider-descriptor">
        <div className="descriptor-label-row">
          <span className="descriptor-label">{label}</span>
          {description && <span className="descriptor-desc">{description}</span>}
        </div>
        {sliderRow}
      </div>
    );
  }

  return <div className="slider-descriptor">{sliderRow}</div>;
}
