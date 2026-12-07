/*
 * Copyright (C) 2023 DV Bern AG, Switzerland
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import {
    FallToolbarPO,
    MainNavigationPO,
    TestFaellePO
} from '@dv-e2e/page-objects';
import {getUser} from '@dv-e2e/helper';
import {TestPeriode} from '@dv-e2e/types';
import {MANDANTS} from '@models/mandant';
import {UebersichtVersendeteMailsPO} from '@dv-e2e/page-objects';

// Tests run against the latest Gesuchsperiode, which is the last TestPeriode
const latestPeriode = TestPeriode[TestPeriode.length - 1];

const adminUser = getUser('[1-Superadmin] Super User');

describe('Kibon - generate Tests for uebersichts Versendete Mails calls', () => {
    const userAdminBern = getUser(
        '[2-Admin-Kanton-Bern] Bernhard Röthlisberger'
    );

    before(() => {
        cy.changeMandant(MANDANTS.BERN);
        cy.intercept({resourceType: 'xhr'}, {log: true}); // don't log XHRs
    });

    it('should access the Uebersicht View as Superadmin', () => {
        cy.login(adminUser);
        cy.visit('/#/faelle');

        TestFaellePO.createOnlineTestfall({
            testFall: 'testfall-2',
            gemeinde: 'London',
            periode: latestPeriode,
            betreuungsstatus: 'verfuegt',
            besitzerin: '[5-GS] Jean Chambre'
        });

        MainNavigationPO.getMenuButton().click();
        UebersichtVersendeteMailsPO.getNavigationToMailUebersichtsPage().click();
        cy.url().should('contain', 'uebersichtVersendeteMails');
    });

    it('should not have acces to the Ueberischt View as SB', () => {
        cy.login(userAdminBern);
        cy.visit('/#/faelle');

        MainNavigationPO.getMenuButton().click();
        UebersichtVersendeteMailsPO.getNavigationToMailUebersichtsPage().should(
            'not.exist'
        );
        cy.visit('/#/uebersichtVersendeteMails');
        cy.url().should('contain', 'faelle');
    });
});

describe('Kibon - generate Tests for ubersicht Versendete Mails with Superadmin', () => {
    const validSearchText = 'kiBon Testsystem – Ihr Antrag wurde bearbeitet';
    const invalidSearchText = 'abc123def';
    let fallnummer: string;

    beforeEach(() => {
        cy.login(adminUser);
        cy.visit('/#/uebersichtVersendeteMails');
    });

    it('should display sent Mails', () => {
        TestFaellePO.createOnlineTestfall({
            testFall: 'testfall-1',
            gemeinde: 'London',
            periode: latestPeriode,
            betreuungsstatus: 'verfuegt',
            besitzerin: '[5-GS] Jean Chambre'
        });

        FallToolbarPO.getFallnummer().then(el$ => {
            fallnummer = el$.text();
            cy.visit('/#/uebersichtVersendeteMails');
            filterMailsAndReloadUntilListed(fallnummer);
            UebersichtVersendeteMailsPO.getSentMailsSubject()
                .should('contain.text', fallnummer)
                .and('contain.text', validSearchText);
        });
    });

    it('should sort displayed Mails', () => {
        TestFaellePO.createOnlineTestfall({
            testFall: 'testfall-1',
            gemeinde: 'London',
            periode: latestPeriode,
            betreuungsstatus: 'verfuegt',
            besitzerin: '[5-GS] Jean Chambre'
        });
        cy.visit('/#/uebersichtVersendeteMails');
        UebersichtVersendeteMailsPO.getVersendeteMailTableContent().click();
        UebersichtVersendeteMailsPO.getVersendeteMailTableContent().then(
            $address => {
                var addresses: any[] = [];
                UebersichtVersendeteMailsPO.getSortedMails().then(elements => {
                    addresses = Array.from(elements).map(el =>
                        el
                            .querySelector('span')
                            .textContent.trim()
                            .toLowerCase()
                    );
                    let copy = addresses.filter(el => true);
                    addresses.sort();
                    cy.wrap(copy).should('deep.equal', addresses);
                });
            }
        );
    });

    it('should search existing Mails', () => {
        UebersichtVersendeteMailsPO.getSearchBarSentMails().type(
            validSearchText
        );
        UebersichtVersendeteMailsPO.getSentMailsSubject().should(
            'contain.text',
            validSearchText
        );
    });

    it('should search not existing Mails', () => {
        UebersichtVersendeteMailsPO.getSearchBarSentMails().type(
            invalidSearchText
        );
        UebersichtVersendeteMailsPO.getSentMailsSubject().should('not.exist');
    });

    it('should select Mail amount', () => {
        // force is needed since the touch target overlaps the select
        UebersichtVersendeteMailsPO.getPaginatorMailUebersicht().click({
            force: true
        });
        UebersichtVersendeteMailsPO.getPaginatorAmountMailUebersicht().click();
        UebersichtVersendeteMailsPO.getSentMailsSubject().should(
            'have.length.within',
            10,
            25
        );
    });

    it('should change Table page', () => {
        UebersichtVersendeteMailsPO.getNextMailsInTable().click();
        cy.wait(1500);
        UebersichtVersendeteMailsPO.getNextMailsInTableCheck().should(
            'not.contain.text',
            '1-10'
        );
    });
});

/**
 * The mail of a Verfügung is sent asynchronously and the list is only loaded once,
 * so retrying assertions alone never see it. Filter the list by the Fallnummer, and
 * reload (which resets the filter) until the mail of the given Fall is listed
 * (bounded, the final assertion in the test reports a failure).
 */
function filterMailsAndReloadUntilListed(
    fallnummer: string,
    attemptsLeft = 40
): void {
    UebersichtVersendeteMailsPO.getSearchBarSentMails()
        .clear()
        .type(fallnummer);
    cy.get('body').then($body => {
        const listed = $body
            .find('[data-test="sentMailsSubject"]')
            .text()
            .includes(fallnummer);
        if (listed || attemptsLeft === 0) {
            return;
        }
        // short pause between polls, the mail job runs periodically
        cy.wait(1000);
        cy.reload();
        filterMailsAndReloadUntilListed(fallnummer, attemptsLeft - 1);
    });
}
