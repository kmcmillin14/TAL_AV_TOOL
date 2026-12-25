import { useController, useWatch, type ControllerProps, type FieldPath, type FieldValues } from 'react-hook-form'

/** React Hook Form's Controller, showing an emptied field as empty. The library's own one shows the value the
 *  field held when it appeared whenever the answer is `undefined`, so a cleared saved answer looked still picked. */
export function Controller<T extends FieldValues = FieldValues, N extends FieldPath<T> = FieldPath<T>, O = T>(props: ControllerProps<T, N, O>) {
  const { field, ...state } = useController<T, N, O>(props)
  const value = useWatch({ control: props.control, name: props.name })
  return props.render({ field: { ...field, value }, ...state })
}
