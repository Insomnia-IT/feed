import { Form, type FormInstance, type SelectProps } from 'antd';

import { DIRECTION_HEAD_EDITABLE_ROLE_IDS } from 'shared/constants/volunteer-role';
import useCanAccess from './use-can-access';
import useVisibleDirections from './use-visible-directions';
import { useSelect } from '@refinedev/antd';
import type { VolunteerRoleEntity } from 'interfaces';
import { filterSelectLabelMatches } from './vol-list/filters/filter-select-search';
import { useMemo } from 'react';

export const useVolunteerRoleEdit = ({ form }: { form: FormInstance }) => {
    const canEditAllRoles = useCanAccess({ action: 'role_edit', resource: 'volunteers' });
    const canEditBrigadierRole = useCanAccess({ action: 'brigadier_role_edit', resource: 'volunteers' });
    const visibleDirections = useVisibleDirections();
    const volunteerDirections = (Form.useWatch('directions', form) as Array<string | { id: string }> | undefined) ?? [];
    const currentRole = Form.useWatch('main_role', form) as string | undefined;
    const volunteerDirectionIds = volunteerDirections.map((direction) =>
        String(typeof direction === 'object' && 'id' in direction ? direction.id : direction)
    );
    const hasSharedDirection =
        visibleDirections?.some((directionId) => volunteerDirectionIds.includes(String(directionId))) ?? false;
    const currentRoleIsEditable = DIRECTION_HEAD_EDITABLE_ROLE_IDS.includes(
        currentRole as (typeof DIRECTION_HEAD_EDITABLE_ROLE_IDS)[number]
    );
    const canEditLimitedRole = canEditBrigadierRole && hasSharedDirection && currentRoleIsEditable;

    const { selectProps: volunteerRolesResult } = useSelect<VolunteerRoleEntity>({
        resource: 'volunteer-roles',
        optionLabel: 'name',
        optionValue: 'id',
        pagination: { mode: 'off' },
        sorters: [{ field: 'name', order: 'asc' }]
    });

    const canEditRole = canEditAllRoles || canEditLimitedRole;
    const roleOptions = useMemo(() => volunteerRolesResult.options ?? [], [volunteerRolesResult.options]);
    const processedRoleOptions = useMemo(
        () =>
            canEditAllRoles || !canEditLimitedRole
                ? roleOptions
                : roleOptions.filter((role) =>
                      DIRECTION_HEAD_EDITABLE_ROLE_IDS.includes(
                          role.value as (typeof DIRECTION_HEAD_EDITABLE_ROLE_IDS)[number]
                      )
                  ),
        [canEditAllRoles, canEditLimitedRole, roleOptions]
    );

    const selectProps = useMemo<SelectProps>(
        () => ({
            ...volunteerRolesResult,
            disabled: !canEditRole,
            options: processedRoleOptions,
            showSearch: true,
            filterOption: filterSelectLabelMatches
        }),
        [processedRoleOptions, volunteerRolesResult, canEditRole]
    );

    const arrivalSelectProps = useMemo<SelectProps>(
        () => ({
            ...volunteerRolesResult,
            options: roleOptions,
            showSearch: true,
            filterOption: filterSelectLabelMatches
        }),
        [volunteerRolesResult, roleOptions]
    );

    return {
        selectProps,
        arrivalSelectProps
    };
};
