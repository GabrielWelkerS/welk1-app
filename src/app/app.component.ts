import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';

import { SqliteService } from './database/sqlite.services';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private readonly sqliteService = inject(SqliteService);

  constructor() {
    this.sqliteService.configurarBanco()
        //.then(() => this.sqliteService.cadastrarAluno())
        .then(() => this.sqliteService.excluirAluno(3))
        .then(() => this.sqliteService.listarAlunos())
        //.then(() => this.sqliteService.atualizarAluno(3, 30))
        //.then(() => this.sqliteService.buscarAlunoPorId(3))
        .then((alunos) => console.log(
          'Lista de alunos:',
          JSON.stringify(alunos, null, 2)
        ))
        .catch((erro) => console.error('Erro ao configurar SQLite:', erro));
  }
}
