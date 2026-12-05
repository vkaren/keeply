import { describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

describe('App navigation', () => {
  it('opens the library at the root route', async () => {
    await renderRouter('./app', { initialUrl: '/' });

    expect(screen).toHavePathname('/');
    expect(
      screen.getByRole('header', {
        name: 'Mi biblioteca',
      }),
    ).toBeOnTheScreen();
  });

  it('lets a user return home from an unknown route', async () => {
    await renderRouter('./app', { initialUrl: '/missing-page' });

    expect(
      screen.getByRole('header', { name: 'Esta página no existe.' }),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Volver al inicio'));

    expect(screen).toHavePathname('/');
    expect(
      screen.getByRole('header', {
        name: 'Mi biblioteca',
      }),
    ).toBeOnTheScreen();
  });
});
