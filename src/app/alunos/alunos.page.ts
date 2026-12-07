import { CommonModule } from '@angular/common';
import type { OnInit} from '@angular/core';
import { Component, inject, ChangeDetectorRef} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonRouterLink, IonItem, IonLabel, IonList, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput, ToastController, LoadingController, AlertController} from '@ionic/angular';

import { SqliteService } from '../database/sqlite.services';
import { AlunosService } from '../services/alunos';

@Component({
  selector: 'app-alunos',
  templateUrl: './alunos.page.html',
  styleUrls: ['./alunos.page.scss'],
  imports: [IonList, IonLabel, IonItem, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButton, IonRouterLink, RouterLink, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput],
})
export class AlunosPage implements OnInit {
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
  this.sqliteService.configurarBanco()
    .then(() => this.sqliteService.testarBanco())
    .then(() => this.sqliteService.listarAlunos())
    .then((dados) => {
      console.log('Alunos recebidos do SQLite:', dados);
      this.alunos = dados;
      this.cdr.detectChanges();
    })
    .catch((erro) => {
      console.error('Erro ao carregar alunos:', erro);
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
      
      this.ngOnInit();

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

    this.ngOnInit();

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

      this.alunos = this.alunos.filter(
        item => item.id !== aluno.id
      );

      this.cdr.detectChanges();

      this.mostrarMensagem('Aluno excluido com sucesso!');
    } catch (erro) {
    
      await loading.dismiss();

      console.error('Erro ao excluir aluno:', erro);

      this.mostrarMensagem('Erro ao excluir aluno!');
    }
}

 
  constructor() {}

  //ngOnInit() {}
}

