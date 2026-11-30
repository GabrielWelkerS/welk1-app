import { Component, inject, ChangeDetectorRef,  } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonInput, IonList, IonItem, IonLabel, AlertController, ToastController, LoadingController } from '@ionic/angular';

//Ionic Storage: Import
import { StorageService } from '../services/storage';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [FormsModule, IonItem, IonList, IonCardContent, IonCardSubtitle, IonCardTitle, IonCardHeader, IonCard, IonButton, IonHeader, IonToolbar, IonTitle, IonContent, IonInput, RouterLink, IonLabel],
})
export class HomePage {

  private loadingController = inject(LoadingController);

  private toastController = inject(ToastController);
  //Isso permite utilizar o AlertController em qualquer método da classe.
  private alertController = inject(AlertController);
  //Atualização rápida
  private cdr = inject(ChangeDetectorRef);
  //Storage injetado
  private storageService = inject(StorageService);
  //Ionic Storage: Método para salvar infomrações
  async salvarNome(): Promise<void> {
    await this.storageService.salvar('nome', this.nome);

    alert('Nome salvo com sucesso!');
  }
  //Ionic Storage: Método para recuperar informações
  async buscarNome(): Promise<void> {
    const nomeSalvo = await this.storageService.buscar('nome');

    alert('Nome armazenado: ' + nomeSalvo);
  }
  //Ionic Storage: Método para remover informações
  async excluirNome(): Promise<void> {
    await this.storageService.excluir('nome');

    alert('Nome excluido com seucesso!');
  }
  //Ionic Storage: Método para apagar todos os registro
  async limparStorage(): Promise<void> {
    await this.storageService.limpar();

    alert('Armazenamento limpo com sucesso!');
  }
  //Ionic Storage: Método pega os valores digitados nos campos e salva todos juntos.
  async SalvarAluno(): Promise<void> {
    const aluno = {
      nome: this.nome,
      email: this.email,
      idade: this.idade
    };
    await this.storageService.salvar('aluno', aluno);
    alert('Aluno salvo localmente!');
  }

  //Ioni Storage: Método para recuperar o objeto completo.
  async buscarAluno(): Promise<void> {
    const alunoSalvo = await this.storageService.buscar('aluno');

    console.log('Aluno armazenado: ', alunoSalvo);

    alert(
      `
      Nome: ${alunoSalvo.nome}
      E-mail: ${alunoSalvo.email}
      Idade: ${alunoSalvo.idade}
      `
    );
  }
  //Ionic Storage: listas de objetos.
  async salvarListaAlunos(): Promise<void> {
    const alunos = [
      {nome: 'Gabriel', idade: 29},
      {nome: 'Maria', idade: 22},
      {nome: 'João', idade: 25}
    ];
    await this.storageService.salvar('alunos', alunos);

    alert('Lista de alunos salva com sucesso!');
  }
  //Ionic Storage: Método para recuperar a lista de alunos.
  async buscarListaAlunos(): Promise<void> {
  const loading = await this.loadingController.create({
    message: 'Buscando alunos...',
    spinner: 'crescent'
  });

  await loading.present();

  try {
    const alunos = await this.storageService.buscar('alunos');

    this.alunosSalvos = alunos ?? [];

    if (this.alunosSalvos.length === 0) {
      alert('Nenhum aluno cadastrado!');
      return;
    }

    this.cdr.detectChanges();

    console.log('Alunos na tela:', this.alunosSalvos.length);
    console.log('Lista de alunos:', this.alunosSalvos);

  } 
  catch (erro) {
  console.error('Erro ao buscar alunos:', erro);
  alert('Ocorreu um erro ao buscar os alunos!');
  }
  
  finally {
    await loading.dismiss();
  }
}

  //Armazenar os alunos recuperados do Ionic Storage.
  alunosSalvos: any[] = [];

  //Adicionar alunos no armazenamento local
  async adicionarAlunoLista(): Promise<void> {

    //impedir que um aluno seja cadastrado sem nome.
    if (!this.nome.trim()) {
      alert('Digite o nome do aluno!');
      return;
    }

    const alunos = await this.storageService.buscar('alunos') ?? [];

    //Impedir o cadastro de alunos duplicados.
    const existe = alunos.some(
      (aluno: any) => aluno.nome.toLowerCase() === this.nome.trim().toLocaleLowerCase());
    
    //impedir que a idade seja inválida.
    if (this.idade === null || this.idade <= 0) {
      alert('Digite uma idade válida!');
      return;
    }

      if (existe) {
        alert('Este aluno já está cadastrado!');
        return;
      }

    const novoAluno = {
      nome: 'Pedro',
      idade: 30
    };

    alunos.push(novoAluno);
    await this.storageService.salvar('alunos', alunos);

    this.alunosSalvos = alunos;
    this.cdr.detectChanges();

    alert('Aluno adicionado com sucesso!');
  }

  //Remover um launo da lista.
  async removerAlunoLista(nome: string): Promise<void> {
    const alunos = await this.storageService.buscar('alunos') ?? [];

    const novaLista = alunos.filter(
      (aluno: any) => aluno.nome !== nome
    );
    
    await this.storageService.salvar('alunos', novaLista);

    this.alunosSalvos = novaLista;
    this.cdr.detectChanges();
    this.mostrarToast();
  }
  
  alunoEditando: string | null = null;
  novoNome: string = '';

  nome: string = '';
  email: string = '';
  idade: number | null = null;

  
mostrarMensagem(): void {
  alert('Botão clicado com sucesso!');
}

iniciarEdicao(aluno: any): void {
  this.alunoEditando = aluno.nome;
  this.novoNome = aluno.nome;
  this.idade = aluno.idade;
}

//Método que salva as alterações.
async salvarEdicao(): Promise<void> {
  if (this.alunoEditando === null) {
    return;
  }

  const alunos = await this.storageService.buscar('alunos') ?? [];

  const novaLista = alunos.map((aluno: any) => {
    if (aluno.nome === this.alunoEditando) {
      return {
        ...aluno,
        nome: this.novoNome,
        idade: this.idade
      };
    }
    return aluno;
  });

  await this.storageService.salvar('alunos', novaLista);

  this.alunosSalvos = novaLista;
  this.cdr.detectChanges();

  alert('Aluno atualizado com sucesso!');
}

async mostrarAlerta(): Promise<void> {
  const alert = await this.alertController.create({
    header: 'Atenção!',
    message: 'Este é meu primeiro alerta com Ionic.',
    buttons: ['OK']
  });
  await alert.present();
}

async confirmarExclusao(): Promise<void> {
  const alerta = await this.alertController.create({
    header: 'Confirmar exclusão',
    message: 'Tem certeza que deseja excluir este aluno?',
    buttons: [
      {
        text: 'Cancelar',
        role: 'cancel'
      },
      {
        text: 'Excluir',
        role: 'confirm',
        handler: () => {
          window.alert('Aluno excluído!');
        }
      }
    ]
  });

  await alerta.present();
}

async mostrarToast(): Promise<void> {
  const toast = await this.toastController.create({
    message: 'Aluno excluido com sucesso!',
    duration: 3000,
    position: 'bottom',
    color: 'success'
  });

  await toast.present();
}

async mostrarCarregamento(): Promise<void> {
  const loading = await this.loadingController.create({
    message: 'Carregando...',
    duration: 3000,
    spinner: 'crescent'
  });

  await loading.present();
}

async testarCarregamento(): Promise<void> {
  const loading = await this.loadingController.create({
    message: 'Aguarde...',
    spinner: 'crescent'
  });

  await loading.present();

  setTimeout(async () => {
    await loading.dismiss();
  }, 3000);
}

  constructor() {}
}
