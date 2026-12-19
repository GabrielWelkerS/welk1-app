import { CommonModule } from '@angular/common';
import type { OnInit, OnDestroy } from '@angular/core';
import { Component, inject, ChangeDetectorRef} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { PluginListenerHandle } from '@capacitor/core';
import { Network } from '@capacitor/network';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonRouterLink, IonItem, IonLabel, IonList, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput, ToastController, LoadingController, AlertController} from '@ionic/angular';

import { SqliteService } from '../database/sqlite.services';
import { AlunosService } from '../services/alunos';

@Component({
  selector: 'app-alunos',
  templateUrl: './alunos.page.html',
  styleUrls: ['./alunos.page.scss'],
  imports: [IonList, IonLabel, IonItem, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButton, IonRouterLink, RouterLink, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput],
})
export class AlunosPage implements OnInit, OnDestroy {
  sqliteService = inject(SqliteService);
  //Injeção de dependências
  alunosService = inject(AlunosService);
  //Carregamento continuo.
  private cdr = inject(ChangeDetectorRef);
  //Tratamento de erros
  private toastController = inject(ToastController);
  //Criar caixas de diálogo personalizadas no Ionic.
  private alertController = inject(AlertController);
  //Mostrar uma animação de carregamento
  private loadingController = inject(LoadingController);
  // Armazenar a referência do listener para permitir controlar e remover o monitoramento da conexão.
  private networkListener?: PluginListenerHandle;
  //Controlar se já existe uma sincronização em andamento.
  private sincronizando = false;


  private async monitorarConexao(): Promise<void> {
    if (this.networkListener) {
      return;
    }

    this.networkListener = await Network.addListener(
      'networkStatusChange',
      async (status) => {

      console.log('Estado da conexão:', status.connected);

      if (status.connected) {
        console.log('Internet restabelecida!');

      try {
        await this.atualizarListaAlunos();

      } catch (erro) {
        console.log('Erro na sincronização automática:', erro);
      }
      }
    });
  }

  // Atualizar a lista de alunos exibida na tela.
  private async atualizarListaAlunos(): Promise<void> {
    this.alunos = await this.sqliteService.listarAlunos();
    this.cdr.detectChanges();
  }

  //Executar a sincronização evitando operações simultâneas.
  private async executarSincronizacao(): Promise<void> {
    if (this.sincronizando) {
      console.log('Sincronização já está em andamento!');
      return;
    }
    this.sincronizando = true;

    try {
      await this.sqliteService.sincronizarAlunos();
      await this.atualizarListaAlunos();

    } finally {
      this.sincronizando = false;
    }
  }

  //Método para exibir uma caixa de confirmação.
  async confirmarExclusao(): Promise<boolean> {
    const alert = await this.alertController.create({
      header: 'Confirmar exclusão',
      message: 'Deseja realmente excluir este aluno?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Excluir',
          role: 'confirm'
        }
      ]
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  //Campos de entrada
  async perguntarNome(): Promise<void> {
  const alert = await this.alertController.create({
    header: 'Novo aluno',
    inputs: [
      {
        name: 'nome',
        type: 'text',
        placeholder: 'Digite o nome'
      },
      {
        name: 'email',
        type: 'email',
        placeholder: 'Digite o e-mail'
      },
      {
        name: 'idade',
        type: 'number',
        placeholder: 'Digite a idade'
      }
    ],
    buttons: [
      {
        text: 'Cancelar',
        role: 'cancel'
      },
      {
        text: 'Salvar',
        role: 'confirm'
      }
    ]
  });

  await alert.present();

  const { data, role } = await alert.onDidDismiss();

  if (role === 'confirm') {
    const nome = data.values.nome;
    const email = data.values.email;
    const idade = Number(data.values.idade);

    this.alunosService.cadastrar({
      nome: nome,
      email: email,
      idade: idade
    }).subscribe({
      next: () => {
        this.ngOnInit();
        this.mostrarMensagem('Aluno cadastrado com sucesso!');
      },
      error: () => {
        this.mostrarMensagem('Erro ao cadastrar aluno!');
      }
    });
  }
}

  //Método responsável por exibir o carregamento.
  async mostrarCarregamento(): Promise<HTMLIonLoadingElement> {
    const loading = await this.loadingController.create({
      message: 'Carregando...',
      spinner: 'crescent'
    });
    await loading.present();
    return loading;
  }

//Método de notificação
  async mostrarMensagem(mensagem: string): Promise<void> {
    const toast = await this.toastController.create({
      message: mensagem,
      duration: 2000,
      position: 'bottom',
      color: 'success'
    })

    await toast.present();
  }

  //Armazena os alunos recebidos do PostgreSQL por meio da API.
  alunos: any[] = [];

  /*
    Ele faz três coisas:
      1. Chama o método listar() do Service.
      2. Recebe os dados enviados pela API.
      3. Armazena os alunos na variável alunos.
  */
  ngOnInit(): void {

  // Iniciar o banco SQLite.
  this.sqliteService.configurarBanco()
    // Iniciar o monitoramento da conexão.
    .then(() => this.monitorarConexao())
    // Testar o funcionamento do banco.
    .then(() => this.sqliteService.testarBanco())
    // Sincronizar os dados locais com o Spring Boot.
    .then(() => this.sqliteService.testarBanco())
    // Sincronizar os dados locais com o Spring Boot.
    .then(() => this.executarSincronizacao())

    .catch((erro) => {
      console.log('Erro ao carregar alunos:', erro);
    });
}

  nome: string = '';
  email: string = '';
  idade: number | null = null;

  alunoEditando: number | null = null;

  editar(index: number): void {
    const aluno = this.alunos[index];

    this.nome = aluno.nome;
    this.email = aluno.email;
    this.idade = aluno.idade;

    this.alunoEditando = aluno.id;
  }

  async salvarEdicao(): Promise<void> {
    if (this.alunoEditando === null) {
      return;
    }
    const id = this.alunoEditando;

    const nome = this.nome;
    const email = this.email;
    const idade = this.idade;

    if (!nome || !email || idade === null) {
      this.mostrarMensagem('Preencha todos os campos!');
      return;
    }
    const loading = await this.mostrarCarregamento();

    try {
      await this.sqliteService.atualizarAluno(
        id,
        nome,
        email,
        idade
      );

      await loading.dismiss();
      
      await this.executarSincronizacao();

      this.mostrarMensagem('Aluno atualizado com sucesso!');

      this.alunoEditando = null;
      this.nome = '';
      this.email = '';
      this.idade = null;

    } catch (erro) {
      await loading.dismiss();

      console.error('Erro ao atualizar aluno:', erro);

      this.mostrarMensagem('Erro ao atualizar aluno!');
    }
  }

  cancelarEdicao(): void {
    this.alunoEditando = null;

    this.nome = '';
    this.email = '';
    this.idade = null;
  }

 async cadastrar(): Promise<void> {
  if (!this.nome || !this.email || this.idade === null) {
    alert('Preencha todos os campos!');
    return;
  }

  const nome = this.nome;
  const email = this.email;
  const idade = this.idade;

  const loading = await this.mostrarCarregamento();

  try {
    await this.sqliteService.cadastrarAluno(
      nome,
      email,
      idade
    );

    await loading.dismiss();

    try {
      await this.executarSincronizacao();

    } catch (erro) {
      console.warn('Cadastro salvo localmente. Sincronização pendente:', erro);
      await this.atualizarListaAlunos();
    }

    this.mostrarMensagem('Aluno cadastrado com sucesso!');

    this.nome = '';
    this.email = '';
    this.idade = null;

  } catch (erro) {
    await loading.dismiss();

    console.error('Erro ao cadastrar aluno:', erro);

    this.mostrarMensagem('Erro ao cadastrar aluno!');
  }
}

  async excluir(index: number): Promise<void> {
  
    const confirmou = await this.confirmarExclusao();

    if (!confirmou) {
      return;
    }

  const aluno = this.alunos[index];

  const loading = await this.mostrarCarregamento();
  
  try{
    await this.sqliteService.excluirAluno(aluno.id);

      await loading.dismiss();

      await this.executarSincronizacao();

      this.mostrarMensagem('Aluno excluido com sucesso!');
    } catch (erro) {
    
      await loading.dismiss();

      console.error('Erro ao excluir aluno:', erro);

      this.mostrarMensagem('Erro ao excluir aluno!');
    }
}

  // Remove o monitoramento da conexão quando a página é destruida.
  ngOnDestroy(): void {
    this.networkListener?.remove();
    this.networkListener = undefined;
  }
 
  constructor() {}

  //ngOnInit() {}
}

