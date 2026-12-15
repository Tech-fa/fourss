import * as yup from 'yup'

export const contractorFormSchema = yup.object({
    name: yup.string().trim().required('name_required'),
    ownerId: yup.string().required('owner_required'),
})