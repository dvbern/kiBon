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
import {Directive} from '@angular/core';

@Directive({
    selector: 'select[kibGesuchSharedFormSelect]',
    host: {
        class: 'tw:block tw:w-full tw:h-[4rem] tw:pl-[1rem] tw:pr-[2em] tw:border-0 tw:rounded-none tw:appearance-none tw:bg-contrast-lightest tw:text-contrast-darkest tw:text-[1.6rem] tw:font-bold tw:tracking-[0.1rem] tw:leading-[2rem] tw:cursor-pointer tw:focus:outline-2 tw:focus:outline-contrast-darkest tw:focus:outline-offset-0 tw:aria-invalid:bg-[#ffe6e6] tw:disabled:bg-contrast-default tw:disabled:cursor-not-allowed'
    }
})
export class GesuchSharedFormSelect {}
