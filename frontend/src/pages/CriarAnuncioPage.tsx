import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnuncioForm, type AnuncioFormValues } from '../components/anuncios';
import { listasService } from '../services/listasService';
import { useAppDispatch, useAppSelector } from '../store';
import { criarAnuncioThunk, limparAnuncioDetalhe } from '../store/anunciosSlice';
import type { Categoria, NovoAnuncioForm, OpcaoEstadoConservacao } from '../types';
import { Button } from '../components/ui';
import { AppHeader } from '../components/AppHeader';

export function CriarAnuncioPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { carregando, erro, errosCampos } = useAppSelector((state) => state.anuncios);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [estadosConservacao, setEstadosConservacao] = useState<OpcaoEstadoConservacao[]>([]);
  const [carregandoOpcoes, setCarregandoOpcoes] = useState(true);
  const [erroOpcoes, setErroOpcoes] = useState('');

  useEffect(() => {
    dispatch(limparAnuncioDetalhe());
    let ativo = true;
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
    return () => { ativo = false; };
  }, [dispatch]);

  async function publicar(values: AnuncioFormValues) {
    const dados: NovoAnuncioForm = {
      titulo: values.titulo,
      descricao: values.descricao,
      modalidade: values.modalidade,
      preco: values.preco,
      estadoConservacao: values.estadoConservacao,
      categoriaId: values.categoriaId,
      localEntrega: values.localEntrega,
      fotos: values.fotos,
      capaIndice: values.capaIndice ?? 0,
    };
    const resultado = await dispatch(criarAnuncioThunk(dados));
    if (criarAnuncioThunk.fulfilled.match(resultado)) {
      navigate(`/anuncios/${resultado.payload.id}`, { replace: true });
    }
  }

  if (carregandoOpcoes) {
    return <main className="anuncio-page"><AppHeader /><div className="anuncio-page-status">Carregando opções do anúncio...</div></main>;
  }

  return (
    <main className="anuncio-page">
      <section className="anuncio-page-content">
        <AppHeader>
          <div className="anuncio-page-heading__title">
            <h1>Criar anúncio</h1>
            <p>Preencha os dados e publique seu item para os estudantes do campus.</p>
          </div>
          <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Voltar</Button>
        </AppHeader>
        {erroOpcoes ? (
          <div className="anuncio-alert-error" role="alert">{erroOpcoes}</div>
        ) : (
          <AnuncioForm
            categorias={categorias}
            estadosConservacao={estadosConservacao}
            carregando={carregando}
            erro={erro}
            errosCampos={errosCampos}
            onSubmit={publicar}
          />
        )}
      </section>
    </main>
  );
}
