import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CardViewPage } from './card-view.page';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { cardsMock } from '../../../mockData/cards.mock';
import { BehaviorSubject, of } from 'rxjs';
import { CardService } from '../../data-access/card/card.service';
import { UserService } from '../../../shared/data-access/user/user.service';
import { RatingService } from '../../data-access/rating/rating.service';
import { EnvironmentService } from '../../../shared/environment/environment.service';
import { CURRENT_EXPANSION, ExpansionService } from '@app/shared/data-access/expansion/expansion.service';
import { AnalyticsService } from '@app/shared/analytics/analytics.service';
import { HearthstoneClass } from '@shared/models/hs-card';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

const serviceMock = {
  getCards: jest.fn(() => of(cardsMock.map(card => ({ card, hsClass: card.hsClass, rating: card.rating, chatRating: card.chatRating })))),
  getCompareReviewersCards: jest.fn(() => of([])),
  loading: {
    pipe: jest.fn(() => of(false))
  }
}

const userServiceMock = {
  getUserByUsername: jest.fn((username) => of({ name: 'molino_hs', image: '', isStreamer: true })),
  getUser: jest.fn(() => of({ name: 'molino_hs', image: '', isStreamer: true })),
  userIsStreamer: jest.fn(() => of(true)),
  getUserToken: jest.fn(() => 'mock-token'),
  loggedUser: of({ name: 'molino_hs', image: '',  isStreamer: true }),
  users: of([]),
}

const ratingServiceMock = {
  rateCard: jest.fn(() => of({}))
}

const queryParamsSubject = new BehaviorSubject<Record<string, string | undefined>>({ expansion: 'mock_expansion' });

const activatedRouteMock = {
  params: of({ username: 'molino_hs'}),
  queryParams: queryParamsSubject.asObservable()
}

const environmentServiceMock = {
  isInPreExpansionSeason: jest.fn(() => true),
}

const expansionServiceMock = {
  activeExpansion: of(CURRENT_EXPANSION),
}

const analyticsServiceMock = {
  trackEvent: jest.fn(),
}

describe('CardViewComponent', () => {
  let component: CardViewPage;
  let fixture: ComponentFixture<CardViewPage>;

  beforeAll(() => {
    Object.defineProperty(globalThis, 'IntersectionObserver', {
      writable: true,
      configurable: true,
      value: class {
        observe = jest.fn();
        disconnect = jest.fn();
        unobserve = jest.fn();
      },
    });
  });

  beforeEach(() => {
    queryParamsSubject.next({ expansion: 'mock_expansion' });
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: activatedRouteMock },
        { provide: CardService, useValue: serviceMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: RatingService, useValue: ratingServiceMock },
        { provide: EnvironmentService, useValue: environmentServiceMock },
        { provide: ExpansionService, useValue: expansionServiceMock },
        { provide: AnalyticsService, useValue: analyticsServiceMock }
      ],
      imports: [HttpClientTestingModule, NoopAnimationsModule]
    });
    userServiceMock.loggedUser = of({ name: 'molino_hs', image: '', isStreamer: true });
    const router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(CardViewPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show hide chat ratings button when it is pre-expansion season and user is a streamer', () => {
    const recordChatButton = fixture.debugElement.query(
      By.css('[data-testid="record-chat-ratings-button"]')
    );
    const hideChatButton = fixture.debugElement.query(
      By.css('[data-testid="hide-chat-ratings-button"]')
    );
    const message = fixture.debugElement.query(
      By.css('[data-testid="not-pre-expansion-message"]')
    );

    expect(recordChatButton).toBeFalsy();
    expect(hideChatButton).toBeTruthy();
    expect(message).toBeFalsy();
  });

  it('should show record chat ratings button when it is pre-expansion season and user is NOT a streamer', () => {
    userServiceMock.loggedUser = of({ name: 'molino_hs', image: '', isStreamer: false });
    fixture = TestBed.createComponent(CardViewPage);
    fixture.detectChanges();

    const recordChatButton = fixture.debugElement.query(
      By.css('[data-testid="record-chat-ratings-button"]')
    );
    const hideChatButton = fixture.debugElement.query(
      By.css('[data-testid="hide-chat-ratings-button"]')
    );
    const message = fixture.debugElement.query(
      By.css('[data-testid="not-pre-expansion-message"]')
    );

    expect(recordChatButton).toBeTruthy();
    expect(hideChatButton).toBeFalsy();
    expect(message).toBeFalsy();
  });

  it('should NOT show record chat ratings button when it is not pre-expansion season', () => {
    jest.spyOn(environmentServiceMock, 'isInPreExpansionSeason').mockReturnValueOnce(false);
    fixture = TestBed.createComponent(CardViewPage);
    fixture.detectChanges();

    const recordChatButton = fixture.debugElement.query(
      By.css('[data-testid="record-chat-ratings-button"]')
    );
    const hideChatButton = fixture.debugElement.query(
      By.css('[data-testid="hide-chat-ratings-button"]')
    );
    const message = fixture.debugElement.query(
      By.css('[data-testid="not-pre-expansion-message"]')
    );

    expect(recordChatButton).toBeFalsy();
    expect(hideChatButton).toBeFalsy();
    expect(message).toBeTruthy();
  });

  it('should render class filter dropdown and show all cards by default', () => {
    const classFilter = fixture.debugElement.query(
      By.css('[data-testid="class-filter-dropdown"]')
    );
    expect(classFilter).toBeTruthy();
    expect(component.selectedClass).toBeNull();
    expect(component.filteredCards.length).toBe(cardsMock.length);
  });

  it('should filter cards by selected class and reset when cleared', () => {
    const router = TestBed.inject(Router);
    component.onClassFilterChange(HearthstoneClass.MAGE);
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: expect.anything(),
      queryParams: { class: HearthstoneClass.MAGE },
      queryParamsHandling: 'merge',
    });

    const expectedMageCards = cardsMock.filter(
      (c) => c.hsClass === HearthstoneClass.MAGE
    );
    expect(component.filteredCards.length).toBe(expectedMageCards.length);
    expect(
      component.filteredCards.every(
        (c) => c.hsClass === HearthstoneClass.MAGE
      )
    ).toBe(true);

    const renderedCards = fixture.debugElement.queryAll(
      By.css('app-card-grid-item.hidden')
    );
    expect(renderedCards.length).toBe(expectedMageCards.length);

    component.onClassFilterChange(null);
    fixture.detectChanges();

    expect(router.navigate).toHaveBeenCalledWith([], {
      relativeTo: expect.anything(),
      queryParams: { class: null },
      queryParamsHandling: 'merge',
    });
    expect(component.filteredCards.length).toBe(cardsMock.length);
  });

  it('should include dual-class cards when filtering by either class', () => {
    const dualClassCard = {
      ...cardsMock[0],
      name: 'Dual Class Card',
      hsClass: 'Mage/Warrior' as HearthstoneClass,
    };
    serviceMock.getCards.mockReturnValueOnce(
      of([
        ...cardsMock.map((card) => ({
          card,
          hsClass: card.hsClass,
          rating: card.rating,
          chatRating: card.chatRating,
        })),
        {
          card: dualClassCard,
          hsClass: dualClassCard.hsClass,
          rating: dualClassCard.rating,
          chatRating: dualClassCard.chatRating,
        },
      ])
    );

    fixture = TestBed.createComponent(CardViewPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.onClassFilterChange(HearthstoneClass.WARRIOR);
    expect(component.filteredCards.map((c) => c.name)).toEqual([
      'Dual Class Card',
    ]);

    component.onClassFilterChange(HearthstoneClass.MAGE);
    expect(component.filteredCards.map((c) => c.name)).toContain(
      'Dual Class Card'
    );
  });

  it('should initialize class filter from queryParams and ignore invalid values', () => {
    queryParamsSubject.next({
      expansion: 'mock_expansion',
      class: HearthstoneClass.DRUID,
    });
    fixture.detectChanges();

    expect(component.selectedClass).toBe(HearthstoneClass.DRUID);
    expect(
      component.filteredCards.every(
        (c) => c.hsClass === HearthstoneClass.DRUID
      )
    ).toBe(true);

    queryParamsSubject.next({
      expansion: 'mock_expansion',
      class: 'NotAClass',
    });
    fixture.detectChanges();

    expect(component.selectedClass).toBeNull();
    expect(component.filteredCards.length).toBe(cardsMock.length);
  });

  it('should filter cards when dropdown selection changes and preserve filter on rating change', () => {
    const classFilter = fixture.debugElement.query(
      By.css('[data-testid="class-filter-dropdown"]')
    );
    classFilter.triggerEventHandler('onChange', {
      value: HearthstoneClass.MAGE,
    });
    fixture.detectChanges();

    const firstMageCard = component.filteredCards[0];
    expect(firstMageCard.hsClass).toBe(HearthstoneClass.MAGE);
    component.showModal(firstMageCard);
    component.changeCard(1);
    expect(component.modalCard?.hsClass).toBe(HearthstoneClass.MAGE);
    expect(component.modalCard?.name).toBe(component.filteredCards[1].name);

    component.onChangedRate({ rating: 4, card: firstMageCard });
    expect(
      component.filteredCards.every(
        (c) => c.hsClass === HearthstoneClass.MAGE
      )
    ).toBe(true);
  });

});
