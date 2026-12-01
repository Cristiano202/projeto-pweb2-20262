import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { AnuncioForm, type AnuncioFormValues } from '../components/anuncios';
import { listasService } from '../services/listasService';
import { useAppDispatch, useAppSelector } from '../store';
import { editarAnuncioThunk, buscarAnuncioPorIdThunk, limparAnuncioDetalhe } from '../store/anunciosSlice';
import type { Categoria, EdicaoAnuncioForm, OpcaoEstadoConservacao } from '../types';
import { Button } from '../components/ui';
import { AppHeader } from '../components/AppHeader';

export function EditarAnuncioPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { usuario } = useAppSelector((state) => state.auth);
  const { anuncioDetalhe, carregando, erro, errosCampos } = useAppSelector((state) => state.anuncios);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [estadosConservacao, setEstadosConservacao] = useState<OpcaoEstadoConservacao[]>([]);
  const [carregandoOpcoes, setCarregandoOpcoes] = useState(true);
  const [erroOpcoes, setErroOpcoes] = useState('');

  useEffect(() => {
    dispatch(limparAnuncioDetalhe());
    let ativo = true;
    if (id) dispatch(buscarAnuncioPorIdThunk(id));

    Promise.all([
      listasService.listarCategorias(),
      listasService.listarEstadosConservacao(),
    ])
      .then(([resultadoCategorias, resultadoEstados]) => {
        if (ativo) {
          setCategorias(resultadoCategorias);
          setEstadosConservacao(resultadoEstados);
          if (!resultadoEstados.length) {
            setErroOpcoes('A API não retornou estados de conservação.');
          }
        }
      })
      .catch(() => {
        if (ativo) setErroOpcoes('Não foi possível carregar as opções do anúncio.');
      })
      .finally(() => {
        if (ativo) setCarregandoOpcoes(false);
      });

    return () => {
      ativo = false;
      dispatch(limparAnuncioDetalhe());
    };
  }, [dispatch, id]);

  async function salvar(values: AnuncioFormValues) {
    if (!id) return;
    const dados: EdicaoAnuncioForm = {
      titulo: values.titulo,
      descricao: values.descricao,
      modalidade: values.modalidade,
      preco: values.preco,
      estadoConservacao: values.estadoConservacao,
      categoriaId: values.categoriaId,
      localEntrega: values.localEntrega,
      fotosMantidas: values.fotosMantidas.map((foto) => foto.id),
      fotos: values.fotos,
      capaId: values.capaId,
      capaIndice: values.capaIndice,
    };
    const resultado = await dispatch(editarAnuncioThunk({ id, dados }));
    if (editarAnuncioThunk.fulfilled.match(resultado)) {
      navigate(`/anuncios/${id}`, { replace: true });
    }
  }

  if (carregando || carregandoOpcoes) {
    return <main className="anuncio-page"><AppHeader /><div className="anuncio-page-status">Carregando anúncio e opções...</div></main>;
  }

  if (erro && !anuncioDetalhe) {
    return <main className="anuncio-page"><AppHeader /><div className="anuncio-page-status anuncio-alert-error" role="alert">{erro}</div></main>;
  }

  if (!anuncioDetalhe) {
    return <main className="anuncio-page"><AppHeader /><div className="anuncio-page-status">Anúncio não encontrado.</div></main>;
  }

  if (anuncioDetalhe.anunciante.id !== usuario?.id) {
    return <Navigate to={`/anuncios/${anuncioDetalhe.id}`} replace />;
  }

  return (
    <main className="anuncio-page">
      <section className="anuncio-page-content">
        <AppHeader>
          <div className="anuncio-page-heading__title">
            <h1>Editar anúncio</h1>
            <p>Atualize os dados e as fotos do seu anúncio.</p>
          </div>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Voltar</Button>
        </AppHeader>
        {erroOpcoes ? (
          <div className="anuncio-alert-error" role="alert">{erroOpcoes}</div>
        ) : (
          <AnuncioForm
            key={anuncioDetalhe.id}
            categorias={categorias}
            estadosConservacao={estadosConservacao}
            initialAnuncio={anuncioDetalhe}
            carregando={carregando}
            erro={erro}
            errosCampos={errosCampos}
            onSubmit={salvar}
          />
        )}
      </section>
    </main>
  );
}
