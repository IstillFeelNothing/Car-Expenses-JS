import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Request, Response } from 'express';

export interface ErrorResponseBody {
  statusCode: number;
  message: string;
  error: string;
}

const STATUS_TEXT: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Bad Request',
  [HttpStatus.NOT_FOUND]: 'Not Found',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Internal Server Error',
};

/** Повідомлення, які Nest формує сам англійською. */
function isDefaultRouteNotFound(exception: HttpException): boolean {
  return (
    exception instanceof NotFoundException &&
    /^Cannot [A-Z]+ /.test(exception.message)
  );
}

function extractMessage(exception: HttpException): string {
  const response = exception.getResponse();
  if (typeof response === 'string') {
    return response;
  }
  const message = (response as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.join(' ');
  }
  return typeof message === 'string' ? message : exception.message;
}

/** Єдиний JSON-формат помилок для /api/*: { statusCode, message, error }. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let body: ErrorResponseBody;

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const message = isDefaultRouteNotFound(exception)
        ? `Маршрут ${request.method} ${request.path} не знайдено.`
        : extractMessage(exception);
      body = {
        statusCode,
        message,
        error: STATUS_TEXT[statusCode] ?? exception.name,
      };
    } else {
      this.logger.error(exception);
      body = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Внутрішня помилка сервера.',
        error: STATUS_TEXT[HttpStatus.INTERNAL_SERVER_ERROR],
      };
    }

    response.status(body.statusCode).json(body);
  }
}
