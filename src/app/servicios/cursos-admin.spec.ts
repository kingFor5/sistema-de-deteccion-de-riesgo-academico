import { TestBed } from '@angular/core/testing';

import { CursosAdmin } from './cursos-admin';

describe('CursosAdmin', () => {
  let service: CursosAdmin;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CursosAdmin);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
