variable "environment" {
  type        = string
  description = "Deployment environment name, e.g. staging or production"
}

variable "location" {
  type        = string
  description = "Azure region for deployment"
  default     = "eastus"
}

variable "resource_group_name" {
  type        = string
  description = "Name of the Azure resource group"
}

variable "cluster_name" {
  type        = string
  description = "AKS cluster name"
}

variable "acr_name" {
  type        = string
  description = "Azure Container Registry name"
}

variable "key_vault_name" {
  type        = string
  description = "Azure Key Vault name"
}

variable "node_count" {
  type        = number
  default     = 3
}

variable "node_vm_size" {
  type        = string
  default     = "Standard_D4s_v3"
}

variable "admin_username" {
  type        = string
  default     = "azureuser"
}

variable "tags" {
  type        = map(string)
  default     = {
    project     = "enterprise-ai-workflow-copilot"
    environment = "staging"
  }
}
