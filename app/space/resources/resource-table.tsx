"use client"

import { useState } from "react"
import { DataTable } from "@/components/data-table"
import { AddResourceForm } from "./add-resource-form"
import { useAddressRecord } from "@/components/beside/use-address-record"
import { useBeside } from "@/components/beside/use-beside"
import { openRoomAction } from "./panel-data"
import { RoomPanel } from "./room-panel"
import type { ResourceDto, ResourceStatus } from "@/lib/service/HsService"
import { createColumns } from "./columns"
import { RESOURCE_STATUS_TABS } from "./resource-status"

interface ResourceTableProps {
    /** Null when they could not be loaded, which must not read as none. */
    data: ResourceDto[] | null
    totalCount?: number
    resourceTypeNames?: Record<string, string>
    activeResourceTypeId?: string
    activeStatus?: ResourceStatus
    /** Only admins may change or archive a room. */
    canManage: boolean
}

export function ResourceTable({ data, totalCount, resourceTypeNames = {}, activeResourceTypeId, activeStatus, canManage }: Readonly<ResourceTableProps>) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false)
    const [editingResource, setEditingResource] = useState<ResourceDto | null>(null)

    const handleEdit = (resource: ResourceDto) => {
        setEditingResource(resource)
        setIsDrawerOpen(true)
    }

    const handleClose = () => {
        setIsDrawerOpen(false)
        setEditingResource(null)
    }

    const selected = useAddressRecord({ param: "room", rows: data, load: openRoomAction })
    const beside = useBeside({
        selected,
        noun: "room",
        render: (room, place) => (
            <RoomPanel key={room.id} room={room} canManage={canManage} onEdit={handleEdit} {...place} />
        ),
    })

    const columns = createColumns({
        hrefFor: selected.hrefFor,
        canManage,
        onDetails: ({ id }) => beside.open(id),
        onEdit: handleEdit,
        resourceTypeNames,
    })

    return (
        <>
            {/* Remount on filter change so the table re-reads pagination from the URL. */}
            <DataTable
                key={`${activeResourceTypeId ?? "all"}-${activeStatus ?? "all"}`}
                columns={columns}
                data={data}
                totalCount={totalCount}
                showStatusTabs={true}
                statusTabOptions={RESOURCE_STATUS_TABS}
                inlineFilters
                filters={[
                    {
                        key: "resourceTypeId",
                        label: "Type",
                        value: activeResourceTypeId,
                        options: Object.entries(resourceTypeNames).map(([value, label]) => ({ value, label })),
                    },
                ]}
                stacked
                aside={beside.aside}
                selectedRow={(room) => room.id === selected.id}
            />
            <AddResourceForm
                key={editingResource?.id || 'create'}
                isOpen={isDrawerOpen}
                onClose={handleClose}
                editingResource={editingResource}
            />
            {beside.sheet}
        </>
    )
}
