// controller는 라우터하는 쪽이니까.
import express, { type Router } from 'express';

export abstract class BaseController {
  router: Router;

  constructor() {
    this.router = express.Router();
  }

  abstract routes(): Router;
}
