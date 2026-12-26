"use client"

import { useState } from "react"
import { DataTable } from "@/components/data-table"
import { AddResourceForm } from "./add-resource-form"
import { ResourceDetailsDialog } from "./resource-details-dialog"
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
}

export function ResourceTable({ data, totalCount, resourceTypeNames = {}, activeResourceTypeId, activeStatus }: Readonly<ResourceTableProps>) {
    const [isDrawerOpen, setIsDrawerOpen] = useState(false)
    const [editingResource, setEditingResource] = useState<ResourceDto | null>(null)
    const [detailsResource, setDetailsResource] = useState<ResourceDto | null>(null)

    const handleEdit = (resource: ResourceDto) => {
        setEditingResource(resource)
        setIsDrawerOpen(true)
    }

    const handleClose = () => {
        setIsDrawerOpen(false)
        setEditingResource(null)
    }

    const columns = createColumns({
        onDetails: setDetailsResource,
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
            />
            <AddResourceForm
                key={editingResource?.id || 'create'}
                isOpen={isDrawerOpen}
                onClose={handleClose}
                editingResource={editingResource}
            />
            {detailsResource && (
                <ResourceDetailsDialog
                    key={detailsResource.id}
                    resource={detailsResource}
                    open
                    onOpenChange={(next) => {
                        if (!next) setDetailsResource(null)
                    }}
                    // Hand over: the details dialog closes first so the two never stack.
                    onEdit={() => {
                        const resource = detailsResource
                        setDetailsResource(null)
                        handleEdit(resource)
                    }}
                    resourceTypeName={resourceTypeNames[detailsResource.resourceTypeId]}
                />
            )}
        </>
    )
}


