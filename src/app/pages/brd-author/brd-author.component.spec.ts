import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BrdAuthorComponent } from './brd-author.component';

describe('BrdAuthorComponent', () => {
  let component: BrdAuthorComponent;
  let fixture: ComponentFixture<BrdAuthorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrdAuthorComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BrdAuthorComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
