import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { Observable } from "rxjs";

@Injectable({
    providedIn: 'root'
})
export class AlunosService {
    private http = inject(HttpClient);
    private apiUrl = 'http://192.168.1.74:8080/alunos';

    listar(): Observable<any[]> {
        return this.http.get<any[]>(this.apiUrl);
    }

    buscarPorId(id: number): Observable<any> {
        return this.http.get(`${this.apiUrl}/${id}`);
    }

    cadastrar(aluno: any): Observable<any> {
        return this.http.post(this.apiUrl, aluno);
    }

    atualizar(id: number, aluno: any): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}`, aluno);
    }

    excluir(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }

    constructor() {}

}

