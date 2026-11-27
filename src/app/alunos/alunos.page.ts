import { CommonModule } from '@angular/common';
import type { OnInit} from '@angular/core';
import { Component, inject, ChangeDetectorRef} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButton, IonRouterLink, IonItem, IonLabel, IonList, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput, ToastController, LoadingController, AlertController} from '@ionic/angular';

import { AlunosService } from '../services/alunos';

@Component({
  selector: 'app-alunos',
  templateUrl: './alunos.page.html',
  styleUrls: ['./alunos.page.scss'],
  imports: [IonList, IonLabel, IonItem, IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonButton, IonRouterLink, RouterLink, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput],
})
export class AlunosPage implements OnInit {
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
    this.alunosService.listar().subscribe(dados => {
      console.log('Alunos recebidos:', dados);
      this.alunos = dados;
      this.cdr.detectChanges();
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

  const alunoAtualizado = {
    nome: this.nome,
    email: this.email,
    idade: this.idade
  };

  const loading = await this.mostrarCarregamento();

  this.alunosService.atualizar(id, alunoAtualizado).subscribe({
    next: async () => {
      await loading.dismiss();
      this.ngOnInit();
      this.cdr.detectChanges();
      this.mostrarMensagem('Aluno atualizado com suceeso!');

      this.alunoEditando = null;
      this.nome = '';
      this.email = '';
      this.idade = null;
    },
    error: async () => {
      await loading.dismiss();
      this.mostrarMensagem('Erro ao atualizar aluno!');
    }
  });


}

  cancelarEdicao(): void {
    this.alunoEditando = null;

    this.nome = '';
    this.email = '';
    this.idade = null;
  }

  async cadastrar(): Promise<void> {
    if(!this.nome || !this.email || this.idade === null) {
      alert('Preencha todos os campos!');
      return
    }

    const loading = await this.mostrarCarregamento();

    this.alunosService.cadastrar({
      nome: this.nome,
      email: this.email,
      idade: this.idade
    }).subscribe({
        next: async () => {
          await loading.dismiss();
          this.ngOnInit();
          this.mostrarMensagem('Aluno cadastrado com sucesso!');
    },
      error: async () => {
          await loading.dismiss();
          this.mostrarMensagem('Erro ao cadastrar aluno!');
      }
  });

    this.nome = '';
    this.email = '';
    this.idade = null;

    console.log('Lista de alunos:', this.alunos);
  }

  async excluir(index: number): Promise<void> {
  
    const confirmou = await this.confirmarExclusao();

    if (!confirmou) {
      return;
    }

  const aluno = this.alunos[index];

  const loading = await this.mostrarCarregamento();

  this.alunosService.excluir(aluno.id).subscribe({
    next: async () => {
      await loading.dismiss();
      this.alunos = this.alunos.filter(item => item.id !== aluno.id);

      this.cdr.detectChanges();
      this.mostrarMensagem('Aluno excluido com sucesso!');
    },
    error: async () => {
      await loading.dismiss();
      this.mostrarMensagem('Erro ao excluir aluno!');
    }
  });
}

 
  constructor() {}

  //ngOnInit() {}
}

