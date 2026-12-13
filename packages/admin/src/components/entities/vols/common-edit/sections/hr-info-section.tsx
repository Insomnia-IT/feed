import { Form, Input, Select, type SelectProps } from 'antd';
import { useSelect } from '@refinedev/antd';

import { Rules } from 'components/form';
import type { AccessRoleEntity, PersonEntity } from 'interfaces';
import { useVolunteerRoleEdit } from '../../use-volunteer-role-edit';

import styles from '../../common.module.css';

export const HrInfoSection = ({
    canFullEditing,
    denyBadgeEdit,
    roleOptions,
    roleOptionsLoading
}: {
    canFullEditing: boolean;
    denyBadgeEdit: boolean;
    person: PersonEntity | null;
    roleOptions: NonNullable<SelectProps['options']>;
    roleOptionsLoading: boolean;
}) => {
    const form = Form.useFormInstance();

    const { canEditRole, roleOptions: visibleRoleOptions } = useVolunteerRoleEdit({
        form,
        roleOptions
    });

    const { selectProps: accessRoleselectProps } = useSelect<AccessRoleEntity>({
        resource: 'access-roles',
        optionLabel: 'name',
        pagination: { mode: 'off' }
    });

    const onAccessRoleClear = (): void => {
        setTimeout((): void => {
            form.setFieldValue('access_role', '');
        });
    };

    return (
        <>
            <div className={styles.formSection__title}>
                <h4>HR информация</h4>
            </div>
            <div className={styles.fieldsGrid3}>
                <Form.Item className={styles.fieldsGrid3Field} label="Роль" name="main_role" rules={Rules.required}>
                    <Select options={visibleRoleOptions} loading={roleOptionsLoading} disabled={!canEditRole} />
                </Form.Item>
                <Form.Item className={styles.fieldsGrid3Field} label="Право доступа" name="access_role">
                    <Select
                        allowClear
                        disabled={!canFullEditing}
                        onClear={onAccessRoleClear}
                        {...accessRoleselectProps}
                    />
                </Form.Item>
                <Form.Item className={styles.fieldsGrid3Field} label="Должность" name="position">
                    <Input disabled={denyBadgeEdit} />
                </Form.Item>
            </div>
        </>
    );
};
