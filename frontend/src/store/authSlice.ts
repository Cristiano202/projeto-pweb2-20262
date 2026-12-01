import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { api } from '../services/api';
import { usuarioService } from '../services/usuarioService';
import type { ApiErro, AtualizarUsuarioRequest, UsuarioLogado as UsuarioApi } from '../types';

export type PerfilUsuario = 'ESTUDANTE' | 'ADMIN';

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
  curso?: string;
  telefone?: string;
  fotoUrl?: string;
  perfil: PerfilUsuario;
}

interface AuthState {
  usuario: UsuarioLogado | null;
  token: string | null;
  perfil: PerfilUsuario | null;
  carregando: boolean;
  erro: string | null;
  errosCampos: Record<string, string>;
}

function mapearUsuario(usuario: UsuarioApi): UsuarioLogado {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    curso: usuario.curso?.nome,
    telefone: usuario.telefone || undefined,
    fotoUrl: usuario.fotoUrl || undefined,
    perfil: usuario.papel === 'administrador' ? 'ADMIN' : 'ESTUDANTE',
  };
}

function erroDaApi(error: unknown, mensagemPadrao: string): ApiErro {
  if (axios.isAxiosError<ApiErro>(error) && error.response?.data) {
    return error.response.data;
  }
  return { mensagem: mensagemPadrao };
}

const initialState: AuthState = {
  usuario: JSON.parse(localStorage.getItem('usuario') || 'null'),
  token: localStorage.getItem('token'),
  perfil: (localStorage.getItem('perfil') as PerfilUsuario | null) || null,
  carregando: false,
  erro: null,
  errosCampos: {},
};

export const logout = createAsyncThunk('auth/logout', async () => {
  localStorage.removeItem('token');
  localStorage.removeItem('perfil');
  localStorage.removeItem('usuario');
});

export const loginThunk = createAsyncThunk(
  'auth/login',
  async (credenciais: { email: string; senha: string }, { rejectWithValue }) => {
    try {
      const { data } = await api.post<{ token: string; usuario: UsuarioApi }>('/auth/login', credenciais);
      return { ...data, usuario: mapearUsuario(data.usuario) };
    } catch (err: any) {
      return rejectWithValue(
        err.response?.data || { mensagem: 'Erro ao realizar login', campos: {} }
      );
    }
  }
);

export const loginAdminThunk = createAsyncThunk(
  'auth/loginAdmin',
  async (credenciais: { email: string; senha: string }, { rejectWithValue }) => {
    try {
      const { data } = await api.post<{ token: string; usuario: UsuarioApi }>('/auth/admin/login', credenciais);
      const usuario = mapearUsuario(data.usuario);

      if (usuario.perfil !== 'ADMIN') {
        return rejectWithValue({
          mensagem: 'Acesso negado: esta conta não possui perfil de administrador.',
          campos: {},
        });
      }

      return { ...data, usuario };
    } catch (err: any) {
      return rejectWithValue(
        err.response?.data || { mensagem: 'Erro ao realizar login administrativo', campos: {} }
      );
    }
  }
);

export const cadastroThunk = createAsyncThunk(
  'auth/cadastro',
  async (
    dados: { nome: string; email: string; senha: string; cursoId: number; telefone?: string },
    { rejectWithValue }
  ) => {
    try {
      const { data } = await api.post<{ token: string; usuario: UsuarioApi }>('/auth/cadastro', dados);
      return { ...data, usuario: mapearUsuario(data.usuario) };
    } catch (err: any) {
      return rejectWithValue(
        err.response?.data || { mensagem: 'Erro ao realizar cadastro', campos: {} }
      );
    }
  }
);

export const restaurarSessaoThunk = createAsyncThunk(
  'auth/restaurarSessao',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    const usuarioSalvo = JSON.parse(localStorage.getItem('usuario') || 'null');
    const perfilSalvo = (localStorage.getItem('perfil') as PerfilUsuario | null) || 'ESTUDANTE';

    if (!token) return rejectWithValue(null);

    try {
      const { data } = await api.get<UsuarioApi>('/usuarios/eu');
      const usuario = mapearUsuario(data);
      return {
        token,
        usuario,
        perfil: usuario.perfil,
      };
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('perfil');
        localStorage.removeItem('usuario');
        return rejectWithValue(null);
      }
      return { token, usuario: usuarioSalvo, perfil: perfilSalvo };
    }
  }
);

export const atualizarPerfilThunk = createAsyncThunk<
  UsuarioLogado,
  { dados: AtualizarUsuarioRequest; foto?: File },
  { rejectValue: ApiErro }
>('auth/atualizarPerfil', async ({ dados, foto }, { dispatch, rejectWithValue }) => {
  try {
    let usuario = await usuarioService.atualizarDados(dados);
    dispatch(atualizarUsuarioLogado(mapearUsuario(usuario)));

    if (foto) {
      usuario = await usuarioService.atualizarFoto(foto);
      dispatch(atualizarUsuarioLogado(mapearUsuario(usuario)));
    }

    return mapearUsuario(usuario);
  } catch (error) {
    return rejectWithValue(erroDaApi(error, 'Não foi possível atualizar o perfil.'));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    atualizarUsuarioLogado(state, action: PayloadAction<Partial<UsuarioLogado>>) {
      if (state.usuario) {
        state.usuario = { ...state.usuario, ...action.payload };
        localStorage.setItem('usuario', JSON.stringify(state.usuario));
      }
    },
    limparErrosAuth(state) {
      state.erro = null;
      state.errosCampos = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginThunk.pending, (state) => {
        state.carregando = true;
        state.erro = null;
        state.errosCampos = {};
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.carregando = false;
        state.token = action.payload.token;
        state.usuario = action.payload.usuario || null;
        state.perfil = action.payload.usuario?.perfil || 'ESTUDANTE';
        localStorage.setItem('token', state.token!);
        localStorage.setItem('perfil', state.perfil!);
        if (state.usuario) localStorage.setItem('usuario', JSON.stringify(state.usuario));
      })
      .addCase(loginThunk.rejected, (state, action: any) => {
        state.carregando = false;
        state.erro = action.payload?.mensagem || 'Falha na autenticação';
        state.errosCampos = action.payload?.campos || {};
      })
      .addCase(loginAdminThunk.pending, (state) => {
        state.carregando = true;
        state.erro = null;
        state.errosCampos = {};
      })
      .addCase(loginAdminThunk.fulfilled, (state, action) => {
        state.carregando = false;
        state.token = action.payload.token;
        state.usuario = action.payload.usuario || null;
        state.perfil = action.payload.usuario?.perfil || 'ADMIN';
        localStorage.setItem('token', state.token!);
        localStorage.setItem('perfil', state.perfil!);
        if (state.usuario) localStorage.setItem('usuario', JSON.stringify(state.usuario));
      })
      .addCase(loginAdminThunk.rejected, (state, action: any) => {
        state.carregando = false;
        state.erro = action.payload?.mensagem || 'Falha na autenticação administrativa';
        state.errosCampos = action.payload?.campos || {};
      })
      .addCase(cadastroThunk.pending, (state) => {
        state.carregando = true;
        state.erro = null;
        state.errosCampos = {};
      })
      .addCase(cadastroThunk.fulfilled, (state, action) => {
        state.carregando = false;
        if (action.payload.token) {
          state.token = action.payload.token;
          state.usuario = action.payload.usuario || null;
          state.perfil = action.payload.usuario?.perfil || 'ESTUDANTE';
          localStorage.setItem('token', state.token!);
          localStorage.setItem('perfil', state.perfil!);
          if (state.usuario) localStorage.setItem('usuario', JSON.stringify(state.usuario));
        }
      })
      .addCase(cadastroThunk.rejected, (state, action: any) => {
        state.carregando = false;
        state.erro = action.payload?.mensagem || 'Falha ao cadastrar';
        state.errosCampos = action.payload?.campos || {};
      })
      .addCase(restaurarSessaoThunk.fulfilled, (state, action) => {
        state.token = action.payload.token;
        state.usuario = action.payload.usuario;
        state.perfil = action.payload.perfil;
      })
      .addCase(atualizarPerfilThunk.pending, (state) => {
        state.carregando = true;
        state.erro = null;
        state.errosCampos = {};
      })
      .addCase(atualizarPerfilThunk.fulfilled, (state, action) => {
        state.carregando = false;
        state.usuario = action.payload;
        state.perfil = action.payload.perfil;
        localStorage.setItem('usuario', JSON.stringify(action.payload));
        localStorage.setItem('perfil', action.payload.perfil);
      })
      .addCase(atualizarPerfilThunk.rejected, (state, action) => {
        state.carregando = false;
        state.erro = action.payload?.mensagem || 'Não foi possível atualizar o perfil.';
        state.errosCampos = action.payload?.campos || {};
      })
      .addCase(logout.fulfilled, (state) => {
        state.usuario = null;
        state.token = null;
        state.perfil = null;
        state.carregando = false;
        state.erro = null;
        state.errosCampos = {};
      })
      .addCase(restaurarSessaoThunk.rejected, (state) => {
        state.token = null;
        state.usuario = null;
        state.perfil = null;
      });
  },
});

export const { atualizarUsuarioLogado, limparErrosAuth } = authSlice.actions;
export default authSlice.reducer;