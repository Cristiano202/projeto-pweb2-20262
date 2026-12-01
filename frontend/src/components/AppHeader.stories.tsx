import { configureStore } from '@reduxjs/toolkit';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import anunciosReducer from '../store/anunciosSlice';
import authReducer from '../store/authSlice';
import { AppHeader } from './AppHeader';

const storyStore = configureStore({
  reducer: {
    auth: authReducer,
    anuncios: anunciosReducer,
  },
  preloadedState: {
    auth: {
      usuario: {
        id: 1,
        nome: 'Maria Silva',
        email: 'maria@academico.ifpb.edu.br',
        perfil: 'ESTUDANTE' as const,
      },
      token: 'storybook-token',
      perfil: 'ESTUDANTE' as const,
      carregando: false,
      erro: null,
      errosCampos: {},
    },
    anuncios: {
      anuncioDetalhe: null,
      carregando: false,
      erro: null,
      errosCampos: {},
    },
  },
});

const meta = {
  title: 'Navegação/AppHeader',
  component: AppHeader,
  decorators: [
    (Story) => (
      <Provider store={storyStore}>
        <MemoryRouter>
          <Story />
        </MemoryRouter>
      </Provider>
    ),
  ],
  tags: ['autodocs'],
} satisfies Meta<typeof AppHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CabeçalhoAutenticado: Story = {};
