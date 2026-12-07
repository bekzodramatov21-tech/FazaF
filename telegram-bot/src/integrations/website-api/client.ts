import axios, { AxiosInstance } from 'axios';
import { logger } from '../../utils/logger';

export class WebsiteApiClient {
  private http: AxiosInstance;

  constructor(baseURL: string, apiKey?: string) {
    this.http = axios.create({
      baseURL: baseURL.replace(/\/+$/, ''),
      timeout: 60000,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
    });
  }

  async health() {
    const { data } = await this.http.get('/health');
    return data;
  }

  async generateDocument(payload: {
    type: string;
    topic: string;
    subject: string;
    language: string;
    pages: number;
    requirements?: string;
  }) {
    const { data } = await this.http.post('/documents/generate', payload);
    return data;
  }

  async exportDocumentBuffer(id: string, format: 'docx' | 'pdf'): Promise<Buffer> {
    const { data } = await this.http.get(`/documents/${id}/export/${format}`, {
      responseType: 'arraybuffer',
    });
    return Buffer.from(data);
  }

  async listDocuments() {
    const { data } = await this.http.get('/documents');
    return data;
  }

  async deleteDocument(id: string) {
    const { data } = await this.http.delete(`/documents/${id}`);
    return data;
  }

  async generatePresentation(payload: {
    topic: string;
    slidesCount: number;
    language: string;
    style: string;
  }) {
    const { data } = await this.http.post('/presentations/generate', payload);
    return data;
  }

  async tutorChat(payload: { message: string; subject?: string }) {
    const { data } = await this.http.post('/tutor/chat', payload);
    return data;
  }

  async generateNotes(payload: { text: string; mode?: string }) {
    const { data } = await this.http.post('/notes/generate', payload);
    return data;
  }

  async generateExam(payload: { subject: string; topic?: string; count?: number }) {
    const { data } = await this.http.post('/exams/generate', payload);
    return data;
  }

  async generateAudio(payload: { text: string; language?: string }) {
    const { data } = await this.http.post('/audio/generate', payload);
    return data;
  }

  async translateText(payload: { text: string; targetLang: string }) {
    const { data } = await this.http.post('/translator/translate', payload);
    return data;
  }

  async analyzeResearch(payload: { topic: string }) {
    const { data } = await this.http.post('/research/analyze', payload);
    return data;
  }

  async practiceSkills(payload: { topic: string; level?: string }) {
    const { data } = await this.http.post('/skills/practice', payload);
    return data;
  }

  async listTasks() {
    const { data } = await this.http.get('/planner');
    return data;
  }

  async createTask(payload: { title: string; dueDate?: string }) {
    const { data } = await this.http.post('/planner', payload);
    return data;
  }
}

export function createApiClient(baseURL: string, apiKey?: string): WebsiteApiClient {
  logger.info({ baseURL }, 'Website API client yaratildi');
  return new WebsiteApiClient(baseURL, apiKey);
}
