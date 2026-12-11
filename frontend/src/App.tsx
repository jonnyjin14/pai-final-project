import React from 'react';
import ResearchApp from '../../app/App';

export default function App() {
  return <ResearchApp downloads={
    <p className="link-row">
      <a className="action" href={import.meta.env.BASE_URL + 'Final_Report.pdf'} download>Download research report (PDF)</a>
      <a href={new URL('../../app/research.json', import.meta.url).href} download="research.json">Download verified daily data (JSON)</a>
    </p>
  } />;
}
