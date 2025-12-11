import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AiService {
  constructor(private http: HttpClient) {}

  // generate content using server-side OpenAI proxy
  async generate(prompt: string, sectionId?: string, projectId?: number): Promise<string> {
    const payload = { prompt, sectionId, projectId };
    const obs = this.http.post<{ text: string }>('/api/generate', payload);
    const res = await firstValueFrom(obs);
    return res?.text ?? '';
  }
}