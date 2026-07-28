variable "subscription_id" {
  type        = string
  description = "Azure subscription ID"
}

variable "location" {
  type        = string
  default     = "eastus"
  description = "Azure region for deployment"
}

variable "resource_group_name" {
  type        = string
  default     = "enterprise-ai-rg"
  description = "Azure resource group name"
}

variable "aks_cluster_name" {
  type        = string
  default     = "enterprise-ai-aks"
  description = "AKS cluster name"
}

variable "acr_name" {
  type        = string
  default     = "enterpriseaicopilotacr"
  description = "Azure Container Registry name"
}

variable "key_vault_name" {
  type        = string
  default     = "enterprise-ai-kv"
  description = "Azure Key Vault name"
}

variable "node_count" {
  type        = number
  default     = 3
  description = "Default AKS node count"
}

variable "node_min_count" {
  type        = number
  default     = 2
  description = "Minimum AKS node count for autoscaling"
}

variable "node_max_count" {
  type        = number
  default     = 6
  description = "Maximum AKS node count for autoscaling"
}

variable "node_vm_size" {
  type        = string
  default     = "Standard_D4s_v3"
  description = "AKS VM size"
}
