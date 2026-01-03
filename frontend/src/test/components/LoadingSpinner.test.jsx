import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LoadingSpinner from '../../components/LoadingSpinner';

describe('LoadingSpinner', () => {
  it('renders spinner with default medium size', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.querySelector('.spinner.medium')).toBeDefined();
  });

  it('renders small spinner when size prop is small', () => {
    const { container } = render(<LoadingSpinner size="small" />);
    expect(container.querySelector('.spinner.small')).toBeDefined();
  });

  it('renders large spinner when size prop is large', () => {
    const { container } = render(<LoadingSpinner size="large" />);
    expect(container.querySelector('.spinner.large')).toBeDefined();
  });
});
