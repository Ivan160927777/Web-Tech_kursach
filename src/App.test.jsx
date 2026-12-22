import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import Notice from './components/Notice';

describe('Notice', () => {
  it('renders message with status role', () => {
    render(<Notice type="error">Ошибка загрузки</Notice>);
    expect(screen.getByRole('status')).toHaveTextContent('Ошибка загрузки');
  });
  it('applies the requested visual state', () => {
    render(<Notice type="success">Курс сохранён</Notice>);
    expect(screen.getByRole('status')).toHaveClass('success');
  });
});
