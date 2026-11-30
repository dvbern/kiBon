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

import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input
} from '@angular/core';
import {ValidationError} from '@angular/forms/signals';
import {TranslatePipe} from '@ngx-translate/core';
import {
    GesuchFormErrorMessageOverrides,
    prioritizeError,
    resolveErrorMessage
} from './gesuch-form-error.util';

/**
 * Renders the prioritized, translated message of a field's validation errors.
 *
 * Size and color are set on the host, so the message looks the same inside and outside of `<mat-form-field>`.
 *
 * Inside a `<mat-form-field>`, place it in a `<mat-error>` (direct child of the form field),
 * so Angular Material keeps handling visibility and accessibility:
 *
 * ```html
 * <mat-error><kib-gesuch-form-error [errors]="form.pensum().errors()" /></mat-error>
 * ```
 *
 * Outside of `<mat-form-field>` (e.g. native `<select>`, `<mat-checkbox>`), the parent container must take over
 * the accessibility: always rendered with `aria-live="polite"`, referenced by the control's `aria-describedby`
 * while the error is shown, with `tw:min-h-[3rem] tw:leading-[3rem]` to reserve the space.
 * See `gesuch-form-select.html` and `gesuch-form-checkbox.html`:
 *
 * ```html
 * <select [attr.aria-invalid]="showError() || null" [attr.aria-describedby]="showError() ? errorId : null">...</select>
 * <div [id]="errorId" aria-live="polite" aria-atomic="true">
 *     @if (showError()) { <kib-gesuch-form-error [errors]="errors()" /> }
 * </div>
 * ```
 */
@Component({
    selector: 'kib-gesuch-form-error',
    imports: [TranslatePipe],
    templateUrl: './gesuch-form-error.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        class: 'tw:text-[1.4rem] tw:text-form-error'
    }
})
export class GesuchFormError {
    errors = input.required<readonly ValidationError[]>();

    /**
     * Allows overriding the translation keys per error kind, replacing the message of that kind
     *
     * <b>Example:</b>
     * ```html
     * <input [formField]="form.pensum()" />
     *
     * <mat-error>
     *     <kib-gesuch-form-error
     *      [errors]="form.pensum().errors()"
     *      [messageOverrides]="{required: 'CUSTOM_REQUIRED_MESSAGE'}" />
     * </mat-error>
     * ```
     * */
    messageOverrides = input<GesuchFormErrorMessageOverrides>({});

    protected readonly message = computed(() => {
        const error = prioritizeError(this.errors());
        return error
            ? resolveErrorMessage(error, this.messageOverrides())
            : null;
    });
}
