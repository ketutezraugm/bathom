import ui from './ui.module.css';

// D31: shown above the header on any page that renders sample figures.
export default function SampleBanner() {
  return (
    <p role="note" className={ui.banner}>
      <strong>Sample data, not live.</strong> Until our first live position opens, this page shows
      example numbers. Then every figure here comes from HashKey Chain.
    </p>
  );
}
