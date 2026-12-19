
// Permite criar serviços e injetar dependências no Angular.
import { Injectable, inject } from '@angular/core';
// Fornece acesso ao plugin SQLite do Capacitor.
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
// Converte Observable em Promise para utilizar async/await.
import { firstValueFrom } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

// Permite realizar requisições HTTP para a API de alunos.
import { AlunosService } from '../services/alunos';

@Injectable({
    //disponibiliza uma única instância do serviço para toda a aplicação.
    providedIn: 'root'
})
//- será responsável por inicializar e controlar nosso banco SQLite.
export class SqliteService {
    //cria o gerenciador de conexões do SQLite.
    private sqlite = new SQLiteConnection(CapacitorSQLite);
    //guardará a conexão com nosso banco de dados.
    private db: any = null;

    //Permite realizar requisições HTTP para o servidor Spring Boot.
    private alunosService = inject(AlunosService);

    //método de inicialização
    async inicializarBanco(): Promise<void> {
        const conexaoAtiva = await this.sqlite.isConnection('escola', false);

        if(
            conexaoAtiva.result) {
                this.db = await this.sqlite.retrieveConnection('escola', false);
            } else {
                this.db = await this.sqlite.createConnection(
                    'escola',
                    false,
                    'no-encryption',
                    1,
                    false
            );
         }
         const bancoAberto = await this.db.isDBOpen();

         if (!bancoAberto.result) {
            await this.db.open();
         }
    }
    //Criar a tabela de alunos
    async criarTabelaAlunos(): Promise<void> {

        if (!this.db) {
            throw new Error('Banco de dados não inicializado!');
        }

        await this.db.execute(
            `CREATE TABLE IF NOT EXISTS alunos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nome TEXT NOT NULL,
                email TEXT,
                idade INTEGER,
                sincronizado INTEGER DEFAULT 0
            );`
        );
        await this.adicionarColunaIdLocal();
    }
    //Preparar o banco de dados
    async configurarBanco(): Promise<void> {
        await this.inicializarBanco();
        await this.criarTabelaAlunos();
        await this.adicionarColunaSincronizado();
        await this.adicionarColunaExcluido();
        await this.adicionarColunaIdServidor();
    }
    //Verificar se a tabela alunos realmente foi criada.
    async testarBanco(): Promise<void> {

        console.log('TESTE DO BANCO INICIADO!')
        const resultado = await this.db.query(
            'SELECT name FROM sqlite_master WHERE type = "table";'
        );
        console.log('Tabelas do banco:', JSON.stringify(resultado.values, null, 2));
        const alunos = await this.db.query('SELECT * FROM alunos;');
        console.log(
            'Dados dos alunos:',
            JSON.stringify(alunos.values, null, 2)
        );
        console.log('Alunos cadastrados:', JSON.stringify(alunos.values, null, 2));
    }
    
    //Adicionar aluno ao banco de dados.

    // Adicionar aluno ao banco de dados.
    async cadastrarAluno(
    nome: string,
    email: string,
    idade: number
    ): Promise<void> {

    const idLocal = uuidv4();

    const sql = `
        INSERT INTO alunos (nome, email, idade, idLocal)
        VALUES (?, ?, ?, ?);
    `;

    const valores = [nome, email, idade, idLocal];

    // Verificar se o banco está aberto antes da gravação.
    console.log(
        'Banco aberto antes do INSERT:',
        JSON.stringify(await this.db.isDBOpen())
    );

    // Executar o INSERT no SQLite.
    const resultado = await this.db.run(sql, valores);

    // Verificar se o banco continua aberto depois da gravação.
    console.log(
        'Banco aberto depois do INSERT:',
        JSON.stringify(await this.db.isDBOpen())
    );

    // Exibir o ID gerado pelo SQLite.
    console.log(
        'ID do aluno inserido:',
        resultado.changes?.lastId
    );

    // Buscar o aluno recém-cadastrado.
    const aluno = await this.buscarAlunoPorId(
        resultado.changes?.lastId
    );

    // Exibir os dados do aluno.
    console.log(
        'Aluno cadastrado no SQLite:',
        JSON.stringify(aluno, null, 2)
    );
    }


    async listarAlunos(): Promise<any[]> {
        const resultado = await this.db.query(
            'SELECT * FROM alunos WHERE excluido = 0;'
        );
        return resultado.values ?? [];
    }

    //Listar todos os alunos pendentes de sincronização com o servidor (incluindo os excluidos).
    async listarPendentesSincronizacao(): Promise<any[]> {
        const resultado = await this.db.query(
            'SELECT * FROM alunos WHERE sincronizado = 0;'
        );
        return resultado.values ?? [];
    }

    async buscarAlunoPorId(id: number): Promise<any> {
        const resultado = await this.db.query(
            'SELECT * FROM alunos  WHERE id = ?;',
            [id]
        );
        return resultado.values?.[0] ?? null;
    }

    async atualizarAluno(
        id: number,
        nome: string,
        email: string,
        idade: number
    ): Promise<void> {
        const sql = `
            UPDATE alunos
            SET nome = ?, email = ?, idade = ?, sincronizado = 0
            WHERE id = ?;
        `;

        const valores = [nome, email, idade, id];

        await this.db.run(sql, valores);

        console.log('Aluno atualizado com sucesso!');
    }

    async excluirAluno(id: number): Promise<void> {
        const sql = `
            UPDATE alunos
            SET excluido = 1, sincronizado = 0
            WHERE id = ?;
        `;
        await this.db.run(sql, [id]);
        const resultado = await this.db.query(
            'SELECT * FROM alunos WHERE id = ?;',
            [id]
        );
        console.log(
            'Aluno após exclusão:',
            JSON.stringify(resultado.values, null, 2)
        );

        console.log('Aluno marcado como excluido!');
    }

    //mMigração de dados para o SQLite
        async adicionarColunaSincronizado(): Promise<void> {
            const resultado = await this.db.query(
                'PRAGMA table_info(alunos);'
            );

            const colunaExiste = resultado.values?.some(
                (coluna: any) => coluna.name === 'sincronizado'
            );

            if (!colunaExiste) {
                await this.db.execute(
                    `ALTER TABLE alunos 
                    ADD COLUMN sincronizado INTEGER DEFAULT 0;`
                );
                console.log('Clouna sincronizada adicionada com sucesso!');
            }
        }

        async adicionarColunaExcluido(): Promise<void> {
            const resultado = await this.db.query(
                'PRAGMA  table_info(alunos);'
            );
            const colunaExiste = resultado.values?.some(
                (coluna: any) => coluna.name === 'excluido'
            );
            if (!colunaExiste) {
                await this.db.execute(
                    `ALTER TABLE alunos
                     ADD COLUMN excluido INTEGER DEFAULT 0;`
                );
                console.log('Coluna excluido adicionada!');
            }
        }

        //Adicionar a coluna idServidor para relacionar os alunos locais ao registros do PostgreSQL.
        async adicionarColunaIdServidor(): Promise<void> {
            const resultado = await this.db.query('PRAGMA table_info(alunos);');

            const colunaExiste = resultado.values?.some(
                (coluna: any) => coluna.name === 'idServidor'
            );

            if (!colunaExiste) {
                await this.db.execute(
                    `ALTER TABLE alunos ADD COLUMN idServidor INTEGER;`
                );
                console.log('Coluna idServidor adicionada!');
            }
        }

        // Salvar o ID do PostgreSQL e marca o aluno como sincronizado.
        async marcarComoSincronizado(
            id: number,
            idServidor: number,
        ): Promise<void> {

            const sql = `
                UPDATE alunos
                SET idServidor = ?, sincronizado = 1
                WHERE id = ?;
            `;
            
            await this.db.run(sql, [idServidor, id]);

            console.log('Aluno sincronizado com sucesso!');
        }

    // Sincronizar cadastros, atualizações e exclusões com o Spring Boot.
    async sincronizarAlunos(): Promise<void> {

    // Buscar todos os registros que possuem alterações pendentes.
    const pendentes = await this.listarPendentesSincronizacao();

    let houveFalha = false;

    console.log('Alunos pendentes:', JSON.stringify(pendentes, null, 2));

    // Percorrer os registros pendentes.
    for (const aluno of pendentes) {

        try {

            // CASO 1: aluno excluído localmente e nunca enviado ao servidor.
            // Como ele não existe no servidor, basta removê-lo do SQLite.
            if (aluno.excluido === 1 && aluno.idServidor == null) {

                await this.db.run(
                    'DELETE FROM alunos WHERE id = ?;',
                    [aluno.id]
                );

                console.log('Aluno removido apenas do SQLite:', aluno.nome);
                continue;
            }

            // CASO 2: aluno novo que ainda não existe no servidor.
            if (aluno.idServidor == null && aluno.excluido === 0) {

                const resposta = await firstValueFrom(
                    this.alunosService.cadastrar({
                        idLocal: aluno.idLocal,
                        nome: aluno.nome,
                        email: aluno.email,
                        idade: aluno.idade
                    })
                );

                // Conferir se o servidor retornou um ID válido.
                if (!resposta?.id) {
                    throw new Error('O servidor não retornou um ID válido.');
                }

                // Salvar o ID do servidor e marcar como sincronizado.
                await this.marcarComoSincronizado(
                    aluno.id,
                    resposta.id
                );

                console.log('Aluno cadastrado no servidor:', aluno.nome);
            }

            // CASO 3: aluno existente no servidor que foi atualizado localmente.
            else if (aluno.idServidor != null && aluno.excluido === 0) {

                await firstValueFrom(
                    this.alunosService.atualizar(aluno.idServidor, {
                        nome: aluno.nome,
                        email: aluno.email,
                        idade: aluno.idade
                    })
                );

                // Marcar como sincronizado mantendo o ID do servidor.
                await this.marcarComoSincronizado(
                    aluno.id,
                    aluno.idServidor
                );

                console.log('Aluno atualizado no servidor:', aluno.nome);
            }

            // CASO 4: aluno existente no servidor que foi excluído localmente.
            else if (aluno.idServidor != null && aluno.excluido === 1) {

                await firstValueFrom(
                    this.alunosService.excluir(aluno.idServidor)
                );

                // Remover do SQLite somente após a exclusão no servidor.
                await this.db.run(
                    'DELETE FROM alunos WHERE id = ?;',
                    [aluno.id]
                );

                console.log('Aluno excluído do servidor:', aluno.nome);
            }

        } catch (erro: any) {

            houveFalha = true;

            // Se ocorrer erro, o registro continua pendente para nova tentativa.
            console.error(
                'Falha ao sincronizar aluno:',
                aluno.nome,
                erro
            );

            console.error('Status HTTP:', erro.status);
            console.error('Mensagem:', erro.message);
            console.error('URL:', erro.url);

            console.error(
                'Resposta do servidor:',
                JSON.stringify(erro.error, null, 2)
            );
        }
    }

    if(houveFalha) {
        console.log('Sincronização finalizada com pendências!');
    } else {
        console.log('Sincronização concluída com suceeso!');
    }

    if (houveFalha) {
        throw new Error('Uma ou mais operações não foram sincronizadas.');
    }
}

    private async adicionarColunaIdLocal(): Promise<void> {
        try {
            await this.db.execute(
                'ALTER TABLE alunos ADD COLUMN idLocal TEXT;'
            );
            console.log('Coluna idLocal criada!');
        } catch {
            console.log('Coluna idLocal já existe.');
        }
    }
        
}

