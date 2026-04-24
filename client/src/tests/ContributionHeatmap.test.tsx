import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ContributionHeatmap from '../components/Heatmap/ContributionHeatmap';
import type { HeatmapDay } from '../types';

function buildTestData(): HeatmapDay[] {
  // Provide data for the last 7 days
  const result: HeatmapDay[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push({
      date: d.toISOString().slice(0, 10),
      total_seconds: i === 0 ? 7200 : i === 1 ? 3600 : 0,
    });
  }
  return result;
}

describe('ContributionHeatmap', () => {
  it('renders without crashing with empty data', () => {
    const { container } = render(<ContributionHeatmap data={[]} />);
    expect(container).toBeTruthy();
  });

  it('renders the SVG heatmap grid', () => {
    const { container } = render(<ContributionHeatmap data={buildTestData()} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
  });

  it('renders approximately 365 day cells', () => {
    const { container } = render(<ContributionHeatmap data={buildTestData()} />);
    const rects = container.querySelectorAll('rect');
    // Should be close to 365 (52 weeks × 7 + a few extra)
    expect(rects.length).toBeGreaterThanOrEqual(350);
    expect(rects.length).toBeLessThanOrEqual(380);
  });

  it('shows month labels', () => {
    render(<ContributionHeatmap data={buildTestData()} />);
    // At least one month label should appear
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const { container } = render(<ContributionHeatmap data={[]} />);
    const textElements = container.querySelectorAll('text');
    const textContents = Array.from(textElements).map((t) => t.textContent ?? '');
    const hasMonthLabel = textContents.some((t) => monthNames.includes(t));
    expect(hasMonthLabel).toBe(true);
  });

  it('shows stats section', () => {
    const { container } = render(<ContributionHeatmap data={buildTestData()} />);
    // Stats row should be present
    expect(container.textContent).toContain('days active');
    expect(container.textContent).toContain('total');
    expect(container.textContent).toContain('Best streak');
  });

  it('shows "Activity Heatmap" heading', () => {
    render(<ContributionHeatmap data={[]} />);
    expect(screen.getByText('Activity Heatmap')).toBeTruthy();
  });

  it('renders cells with correct fill colors based on data intensity', () => {
    const data: HeatmapDay[] = [
      { date: new Date().toISOString().slice(0, 10), total_seconds: 25200 }, // 7h → dark indigo
    ];
    const { container } = render(<ContributionHeatmap data={data} />);
    const rects = container.querySelectorAll('rect');
    const fills = Array.from(rects).map((r) => r.getAttribute('fill'));
    // Should have at least the dark color (#312e81) for 7h day
    expect(fills).toContain('#312e81');
  });

  it('uses light gray for zero-activity days', () => {
    const { container } = render(<ContributionHeatmap data={[]} />);
    const rects = container.querySelectorAll('rect');
    const fills = Array.from(rects).map((r) => r.getAttribute('fill'));
    // Most cells should be the zero-activity color
    expect(fills).toContain('#e2e8f0');
  });
});
