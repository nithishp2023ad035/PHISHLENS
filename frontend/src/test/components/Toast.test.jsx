import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { ToastProvider, useToast } from '../../components/Toast';

// Test component that uses the toast hook
function TestComponent() {
  const toast = useToast();
  
  return (
    <div>
      <button onClick={() => toast.success('Success message')}>Success</button>
      <button onClick={() => toast.error('Error message')}>Error</button>
      <button onClick={() => toast.info('Info message')}>Info</button>
    </div>
  );
}

describe('Toast Component', () => {
  it('renders ToastProvider without crashing', () => {
    render(
      <ToastProvider>
        <div>Test content</div>
      </ToastProvider>
    );
    expect(screen.getByText('Test content')).toBeDefined();
  });

  it('shows success toast when triggered', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    const successButton = screen.getByText('Success');
    successButton.click();

    await waitFor(() => {
      expect(screen.getByText('Success message')).toBeDefined();
    });
  });

  it('shows error toast when triggered', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    const errorButton = screen.getByText('Error');
    errorButton.click();

    await waitFor(() => {
      expect(screen.getByText('Error message')).toBeDefined();
    });
  });

  it('shows info toast when triggered', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    const infoButton = screen.getByText('Info');
    infoButton.click();

    await waitFor(() => {
      expect(screen.getByText('Info message')).toBeDefined();
    });
  });

  it('renders close button for toasts', async () => {
    render(
      <ToastProvider>
        <TestComponent />
      </ToastProvider>
    );

    const successButton = screen.getByText('Success');
    successButton.click();

    await waitFor(() => {
      const closeButtons = screen.getAllByRole('button');
      const closeButton = closeButtons.find(btn => btn.textContent === '×');
      expect(closeButton).toBeDefined();
    });
  });
});
