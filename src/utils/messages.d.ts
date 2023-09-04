import { AxiosError } from 'axios';

interface IMessage {
  title: string;
  message: string;
}

interface Messages {
  apiError: (error: AxiosError) => void;
  alert: (message: IMessage | string) => Promise<void>;
  confirm: (message: IMessage | string) => Promise<boolean>;
  prompt: (message: IMessage | string) => Promise<string>;
  show: (message: string, type?: string) => void;
  warn: (message: IMessage | string) => void;
  error: (error: IMessage | string) => void;
}
