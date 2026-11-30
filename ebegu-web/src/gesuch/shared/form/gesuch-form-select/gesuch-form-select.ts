/*
 * Copyright (C) 2026 DV Bern AG, Switzerland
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

import {_IdGenerator, FocusOptions} from '@angular/cdk/a11y';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    input,
    model,
    output,
    viewChild
} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {FormValueControl, ValidationError} from '@angular/forms/signals';
import {GesuchFormError} from '../gesuch-form-error/gesuch-form-error';
import {GesuchFormErrorMessageOverrides} from '../gesuch-form-error/gesuch-form-error.util';
import {GesuchSharedFormLabel} from '../style/gesuch-shared-form-label';
import {GesuchSharedFormSelect} from '../style/gesuch-shared-form-select';

export interface GesuchFormSelectOption<T> {
    value: T;
    label: string;
}

/**
 * Native select for signal forms.
 *
 * ```html
 * <kib-gesuch-form-select [formField]="form.angebot" [options]="angebotOptions">
 *     <span kibGesuchSharedFormLabelContent>
 *         {{ 'BETREUUNGSANGEBOT_WAEHLEN' | translate }}
 *         <kib-tooltip>...</kib-tooltip>
 *     </span>
 * </kib-gesuch-form-select>
 * ```
 *
 * A selectable "no selection" option (value `null`) can be added with `emptyOptionLabel`.
 * Without it, an empty hidden option is shown while the value is `null`.
 *
 * ```html
 * <kib-gesuch-form-select
 *     [formField]="form.verantwortlicher"
 *     [options]="verantwortlicherOptions()"
 *     [emptyOptionLabel]="'NO_VERANTWORTLICHER_SELECTED' | translate">
 *     <span kibGesuchSharedFormLabelContent>...</span>
 * </kib-gesuch-form-select>
 * ```
 */
@Component({
    selector: 'kib-gesuch-form-select',
    imports: [
        FormsModule,
        GesuchSharedFormLabel,
        GesuchSharedFormSelect,
        GesuchFormError
    ],
    templateUrl: './gesuch-form-select.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'tw:block'
    }
})
export class GesuchFormSelect<T> implements FormValueControl<T | null> {
    value = model<T | null>(null);
    options = input.required<readonly GesuchFormSelectOption<T>[]>();
    /** use to differentiate the option from the pre-defined value when needed */
    compareWith = input<(a: T | null, b: T | null) => boolean>(
        (a, b) => a === b
    );
    errors = input<ValidationError[]>();
    disabled = input<boolean>();
    required = input<boolean>();
    invalid = input<boolean>();
    touched = input<boolean>(false);
    touch = output<void>();
    /** translation keys per error kind, see {@link GesuchFormError} */
    errorMessageOverrides = input<GesuchFormErrorMessageOverrides>({});
    /** set on the inner `<select>`, so Cypress' `cy.select()` works on it */
    dataTest = input<string>();
    /** translated label of a selectable "no selection" option (value `null`) */
    emptyOptionLabel = input<string>();

    /** native `<select>` gets no auto id (unlike matInput): used for label[for] and aria-describedby */
    protected readonly selectId = inject(_IdGenerator).getId(
        'kib-gesuch-form-select-'
    );
    protected readonly errorId = `${this.selectId}-error`;

    protected readonly showError = computed(
        () => (this.errors()?.length ?? 0) > 0 && this.touched()
    );

    private readonly selectElement =
        viewChild.required<ElementRef<HTMLSelectElement>>('selectInput');

    public focus(options?: FocusOptions): void {
        this.selectElement().nativeElement.focus(options);
    }
}
