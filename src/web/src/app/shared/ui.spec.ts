import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Badge, BarChart } from './ui';

describe('Badge', () => {
  it('renders the translated label with the right tone', () => {
    const fixture = TestBed.createComponent(Badge);
    fixture.componentRef.setInput('value', 'Overdue');
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.badge') as HTMLElement;
    expect(el.classList.contains('bad')).toBe(true);
  });
});

describe('BarChart', () => {
  it('draws one bar per point', () => {
    const fixture = TestBed.createComponent(BarChart);
    fixture.componentRef.setInput('points', [{ label: 'A', a: 10 }, { label: 'B', a: 20 }, { label: 'C', a: 5 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('rect.a').length).toBe(3);
  });

  it('draws two series when b is present', () => {
    const fixture = TestBed.createComponent(BarChart);
    fixture.componentRef.setInput('points', [{ label: 'A', a: 10, b: 4 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('rect.b').length).toBe(1);
  });
});
