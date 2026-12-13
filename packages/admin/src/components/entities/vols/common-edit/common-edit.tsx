import { Form, Modal, type SelectProps } from 'antd';
import { useSelect as useAntdSelect } from '@refinedev/antd';
import { useList, useSelect } from '@refinedev/core';
import { type ChangeEvent, useEffect, useMemo, useState } from 'react';

import type {
    FeedTypeEntity,
    GenderEntity,
    GroupBadgeEntity,
    KitchenEntity,
    DirectionEntity,
    StatusEntity,
    TransportEntity,
    VolunteerRoleEntity
} from 'interfaces';
import useCanAccess from '../use-can-access';
import useVisibleDirections from '../use-visible-directions';
import { useQrDuplicationCheck } from './hooks';
import {
    AdditionalSection,
    ArrivalsSection,
    FeedingSection,
    PersonalInfoSection,
    BadgeSection,
    CustomFieldsSection,
    HrInfoSection,
    VolInfoSection,
    PreviousYearsSection
} from './sections';

//TODO: разнести стили по секциям
import styles from '../common.module.css';
import { axios } from 'authProvider';
import { NEW_API_URL } from 'const';
import { useLocation, useParams } from 'react-router';
import { isVolunteerActivatedStatusValue } from 'shared/helpers/volunteer-status';
import { useVolunteerFormReadinessGate, VOLUNTEER_FORM_READINESS_GATES } from '../volunteer-form-readiness';

export const CommonEdit = () => {
    const form = Form.useFormInstance();

    const person = Form.useWatch('person', form);
    const { id: routeVolunteerId } = useParams<{ id: string }>();
    const { search, pathname } = useLocation();

    const isCreationProcess = pathname.includes('create');
    const personIdFromSearch = new URLSearchParams(search).get('person_id');
    const [personPrefillReady, setPersonPrefillReady] = useState(!personIdFromSearch);

    useVolunteerFormReadinessGate(VOLUNTEER_FORM_READINESS_GATES.personPrefill, personPrefillReady);

    const canFullEditing = useCanAccess({ action: 'full_edit', resource: 'volunteers' });
    const denyBadgeEdit = !useCanAccess({ action: 'badge_edit', resource: 'volunteers' });

    // Во время создания нужно редактировать тип питания
    const denyFeedTypeEdit = !useCanAccess({ action: 'feed_type_edit', resource: 'volunteers' }) && !isCreationProcess;
    const canBadgeEdit = useCanAccess({ action: 'badge_edit', resource: 'volunteers' });
    const canUnban = useCanAccess({ action: 'unban', resource: 'volunteers' });
    const canEditGroupBadge = useCanAccess({ action: 'edit', resource: 'group-badges' });
    const canDelete = useCanAccess({ action: 'delete', resource: 'volunteers' });

    useEffect(() => {
        const loadPerson = async () => {
            if (!personIdFromSearch) {
                setPersonPrefillReady(true);
                return;
            }

            setPersonPrefillReady(false);

            try {
                const { data } = await axios.get(`${NEW_API_URL}/persons/${personIdFromSearch}`);

                form.setFieldsValue({
                    person_id: personIdFromSearch,
                    person: data,
                    first_name: data.first_name,
                    last_name: data.last_name,
                    name: data.name,
                    is_vegan: data.is_vegan,
                    gender: data.gender
                });
            } catch (error) {
                console.error('<CommonEdit> loadPerson', error);
            } finally {
                setPersonPrefillReady(true);
            }
        };

        void loadPerson();
    }, [form, personIdFromSearch]);

    const volunteerId = routeVolunteerId ?? form.getFieldValue('id');
    const isBlocked = Form.useWatch('is_blocked', form);
    const { options: kitchenOptions } = useSelect<KitchenEntity>({ resource: 'kitchens', optionLabel: 'name' });
    const { result: feedTypesResult } = useList<FeedTypeEntity>({
        resource: 'feed-types',
        pagination: { pageSize: 100 }
    });
    const { options: genderOptions } = useSelect<GenderEntity>({ resource: 'genders', optionLabel: 'name' });

    const { options: groupBadgeOptions } = useSelect<GroupBadgeEntity>({
        resource: 'group-badges',
        optionLabel: 'name',
        optionValue: 'id',
        pagination: { mode: 'off' }
    });
    const visibleDirections = useVisibleDirections();
    const { selectProps: directionsSelectProps } = useAntdSelect<DirectionEntity>({
        resource: 'directions',
        optionLabel: 'name',
        optionValue: 'id',
        pagination: { mode: 'off' },
        filters: visibleDirections?.length
            ? [
                  {
                      field: 'id',
                      operator: 'in',
                      value: visibleDirections
                  }
              ]
            : []
    });
    const { result: volunteerRolesResult } = useList<VolunteerRoleEntity>({
        resource: 'volunteer-roles',
        pagination: { mode: 'off' }
    });
    const volunteerRoleOptions = useMemo<NonNullable<SelectProps['options']>>(
        () =>
            (volunteerRolesResult.data ?? [])
                .map(({ id, name }) => ({
                    value: id,
                    label: name
                }))
                .sort((left, right) => String(left.label).localeCompare(String(right.label), 'ru')),
        [volunteerRolesResult.data]
    );
    const { options: transportsOptions } = useSelect<TransportEntity>({ resource: 'transports', optionLabel: 'name' });
    const { options: statusesOptions } = useSelect<StatusEntity>({
        resource: 'statuses',
        optionLabel: 'name',
        pagination: { pageSize: 100 }
    });

    const { qrDuplicateVolunteer, setQrDuplicateVolunteer, handleDuplicateQRChange, clearDuplicateQR } =
        useQrDuplicationCheck(form);

    const handleQRChange = (e: ChangeEvent<HTMLInputElement>) => {
        handleDuplicateQRChange(e);
        const { value } = e.target;
        if (value === '') {
            form.setFieldValue('qr', null);
        }
    };
    const handleClear = () => {
        void clearDuplicateQR();
    };

    const handleOpenVolunteer = () => {
        if (qrDuplicateVolunteer) {
            window.location.href = `${window.location.origin}/volunteers/edit/${qrDuplicateVolunteer.id}`;
        }
    };

    const handleCancel = () => {
        setQrDuplicateVolunteer(null);
    };

    useEffect(() => {
        function onHardwareScan(e: CustomEvent<{ scanCode: string }>): void {
            const scanCode = e?.detail?.scanCode;
            if (scanCode) {
                form.setFieldValue('qr', scanCode.replace(/[^A-Za-z0-9]/g, ''));
            }
        }
        document.addEventListener('scan', onHardwareScan);
        return () => {
            document.removeEventListener('scan', onHardwareScan);
        };
    }, [form]);

    return (
        <div className={styles.formWrap}>
            <div className={styles.formCanvas}>
                <section id="section1" className={styles.formSection}>
                    <VolInfoSection
                        denyBadgeEdit={denyBadgeEdit}
                        canEditGroupBadge={canEditGroupBadge}
                        groupBadgeOptions={groupBadgeOptions}
                        directionsOptions={directionsSelectProps.options ?? []}
                        directionsLoading={directionsSelectProps.loading ?? false}
                        onDirectionsSearch={directionsSelectProps.onSearch}
                        person={person}
                    />
                </section>
                <section id="section4badge" className={styles.formSection}>
                    <BadgeSection
                        canFullEditing={canFullEditing}
                        isCreationProcess={isCreationProcess}
                        denyBadgeEdit={denyBadgeEdit}
                        handleQRChange={handleQRChange}
                    />
                </section>
                <section id="section3" className={styles.formSection}>
                    <HrInfoSection
                        canFullEditing={canFullEditing}
                        denyBadgeEdit={denyBadgeEdit}
                        person={person}
                        roleOptions={volunteerRoleOptions}
                        roleOptionsLoading={volunteerRolesResult.isLoading}
                    />
                </section>
                <section id="section2" className={`${styles.formSection} ${styles.formSectionWithSeparatorAction}`}>
                    <ArrivalsSection
                        statusesOptions={statusesOptions}
                        transportsOptions={transportsOptions}
                        teamOptions={directionsSelectProps.options ?? []}
                        teamOptionsLoading={directionsSelectProps.loading ?? false}
                        onTeamSearch={directionsSelectProps.onSearch}
                        roleOptions={volunteerRoleOptions}
                        roleOptionsLoading={volunteerRolesResult.isLoading}
                    />
                </section>
                <section id="section2feed" className={styles.formSection}>
                    <FeedingSection
                        denyBadgeEdit={denyBadgeEdit}
                        denyFeedTypeEdit={denyFeedTypeEdit}
                        kitchenOptions={kitchenOptions}
                        feedTypes={feedTypesResult.data ?? []}
                    />
                </section>
                <section id="section4" className={styles.formSection}>
                    <PersonalInfoSection denyBadgeEdit={denyBadgeEdit} genderOptions={genderOptions} />
                </section>
                <section id="section5" className={styles.formSection}>
                    <CustomFieldsSection canBadgeEdit={canBadgeEdit} volunteerId={volunteerId} />
                </section>
                <section id="section6" className={styles.formSection}>
                    <AdditionalSection
                        isBlocked={isBlocked}
                        canUnban={canUnban}
                        canDelete={canDelete}
                        volunteerId={volunteerId}
                        isCreationProcess={isCreationProcess}
                    />
                </section>
                <section id="section7" className={styles.formSection}>
                    <PreviousYearsSection person={person} />
                </section>
            </div>

            <Modal
                title="Дублирование QR"
                open={
                    qrDuplicateVolunteer !== null &&
                    !qrDuplicateVolunteer?.arrivals?.some(({ status }) => isVolunteerActivatedStatusValue(status))
                }
                onOk={handleClear}
                onCancel={handleCancel}
                okText="Освободить"
            >
                <p>Этот QR уже привязан к другому волонтеру.</p>
                <p>Освободить этот QR код?</p>
            </Modal>

            <Modal
                title="Дублирование QR"
                open={
                    qrDuplicateVolunteer !== null &&
                    qrDuplicateVolunteer?.arrivals?.some(({ status }) => isVolunteerActivatedStatusValue(status))
                }
                onOk={handleOpenVolunteer}
                onCancel={handleCancel}
                okText="Открыть"
            >
                <p>Этот QR уже привязан к активированному волонтеру.</p>
                <p>Открыть карточку этого волонтера?</p>
            </Modal>
        </div>
    );
};
